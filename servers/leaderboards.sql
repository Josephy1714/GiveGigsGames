create table if not exists public.gg_game_scores (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  score integer not null check (score >= 0),
  duration double precision not null,
  friend_code text,
  nonce text not null unique,
  ip_hash text not null,
  ua_hash text not null,
  day_key date not null,
  week_key date not null,
  created_at timestamptz not null default now(),
  hidden boolean not null default false,
  flagged boolean not null default false
);
create index if not exists gg_scores_all_idx on public.gg_game_scores (slug, score desc, created_at, id) where not hidden and not flagged;
create index if not exists gg_scores_day_idx on public.gg_game_scores (slug, day_key, score desc, created_at, id) where not hidden and not flagged;
create index if not exists gg_scores_week_idx on public.gg_game_scores (slug, week_key, score desc, created_at, id) where not hidden and not flagged;
create index if not exists gg_scores_friends_idx on public.gg_game_scores (slug, friend_code, score desc, created_at, id) where not hidden and not flagged;
create index if not exists gg_scores_duplicate_idx on public.gg_game_scores (slug, lower(name), score, created_at desc);
create table if not exists public.gg_score_submissions (
  id bigint generated always as identity primary key,
  actor text not null,
  slug text not null,
  nonce text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists gg_score_submissions_actor on public.gg_score_submissions (actor, created_at);
create table if not exists public.gg_score_reports (
  score_id uuid references public.gg_game_scores (id) on delete cascade,
  actor text not null,
  created_at timestamptz not null default now(),
  primary key (score_id, actor)
);
create index if not exists gg_score_reports_actor on public.gg_score_reports (actor, created_at);

alter table public.gg_game_scores enable row level security;
alter table public.gg_score_submissions enable row level security;
alter table public.gg_score_reports enable row level security;
revoke all on public.gg_game_scores, public.gg_score_submissions, public.gg_score_reports from anon, authenticated;

create or replace function public.gg_scores_board(
  p_slug text, p_period text, p_code text, p_limit integer, p_you uuid default null
) returns jsonb language sql stable set search_path = '' as $$
  with ranked as (
    select id, name, score, created_at as at,
      row_number() over (order by score desc, created_at, id) as rank
    from public.gg_game_scores
    where slug = p_slug and not hidden and not flagged and (
      p_period = 'all'
      or (p_period = 'daily' and day_key = (now() at time zone 'America/New_York')::date)
      or (p_period = 'weekly' and week_key = date_trunc('week', now() at time zone 'America/New_York')::date)
      or (p_period = 'friends' and friend_code = p_code)
    )
  )
  select jsonb_build_object(
    'v', 1,
    'entries', coalesce((select jsonb_agg(to_jsonb(r) order by r.rank) from ranked r
                        where r.rank <= greatest(1, least(p_limit, 25))), '[]'::jsonb),
    'you', (select jsonb_build_object('rank', rank, 'score', score) from ranked where id = p_you)
  );
$$;

create or replace function public.gg_score_submit(
  p_slug text, p_score integer, p_name text, p_actor text, p_agent text, p_nonce text,
  p_code text, p_duration double precision, p_flagged boolean
) returns jsonb language plpgsql set search_path = '' as $$
declare
  score_id uuid;
  board_period text := case when p_code is null then 'daily' else 'friends' end;
begin
  perform pg_advisory_xact_lock(415001, hashtext(p_actor));
  if (select count(*) from public.gg_score_submissions
      where actor = p_actor and created_at >= now() - interval '1 hour') >= 60
     or (select count(*) from public.gg_score_submissions
      where actor = p_actor and slug = p_slug and created_at >= now() - interval '1 hour') >= 10 then
    return jsonb_build_object('limited', true);
  end if;
  insert into public.gg_score_submissions (actor, slug, nonce) values (p_actor, p_slug, p_nonce) on conflict (nonce) do nothing;
  if not found then
    return public.gg_scores_board(p_slug, board_period, p_code, 25);
  end if;
  perform pg_advisory_xact_lock(415002, hashtext(p_slug || ':' || lower(p_name) || ':' || p_score));
  select id into score_id from public.gg_game_scores where nonce = p_nonce;
  if score_id is not null then
    return public.gg_scores_board(p_slug, board_period, p_code, 25);
  end if;
  select id into score_id from public.gg_game_scores where slug = p_slug and lower(name) = lower(p_name)
    and score = p_score and created_at >= now() - interval '10 minutes'
    and friend_code is not distinct from p_code order by created_at limit 1;
  if score_id is null then
    insert into public.gg_game_scores (
      slug, name, score, duration, friend_code, nonce, ip_hash, ua_hash, day_key, week_key, flagged
    ) values (
      p_slug, p_name, p_score, p_duration, p_code, p_nonce, p_actor, p_agent,
      (now() at time zone 'America/New_York')::date,
      date_trunc('week', now() at time zone 'America/New_York')::date, p_flagged
    ) on conflict (nonce) do nothing returning id into score_id;
  end if;
  return public.gg_scores_board(p_slug, board_period, p_code, 25, score_id);
end;
$$;

create or replace function public.gg_score_report(p_slug text, p_id uuid, p_actor text)
returns jsonb language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(415003, hashtext(p_actor));
  if (select count(*) from public.gg_score_reports where actor = p_actor
      and created_at >= now() - interval '1 hour') >= 10 then
    return jsonb_build_object('limited', true);
  end if;
  perform id from public.gg_game_scores where id = p_id and slug = p_slug for update;
  if found then
    insert into public.gg_score_reports(score_id, actor) values (p_id, p_actor) on conflict do nothing;
    if (select count(*) from public.gg_score_reports where score_id = p_id) >= 3 then
      update public.gg_game_scores set hidden = true where id = p_id;
    end if;
  end if;
  return jsonb_build_object('reported', true);
end;
$$;

revoke execute on function public.gg_scores_board(text, text, text, integer, uuid) from public, anon, authenticated;
revoke execute on function public.gg_score_submit(text, integer, text, text, text, text, text, double precision, boolean) from public, anon, authenticated;
revoke execute on function public.gg_score_report(text, uuid, text) from public, anon, authenticated;
grant execute on function public.gg_scores_board(text, text, text, integer, uuid) to service_role;
grant execute on function public.gg_score_submit(text, integer, text, text, text, text, text, double precision, boolean) to service_role;
grant execute on function public.gg_score_report(text, uuid, text) to service_role;
grant select, insert, update on public.gg_game_scores, public.gg_score_submissions, public.gg_score_reports to service_role;
grant usage on sequence public.gg_score_submissions_id_seq to service_role;
