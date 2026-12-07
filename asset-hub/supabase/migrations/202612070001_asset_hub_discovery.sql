create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create table if not exists public.asset_hub_sources (
 id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, adapter text not null, base_url text not null,
 enabled boolean not null default true, poll_interval_hours integer not null default 24 check (poll_interval_hours between 1 and 720),
 last_checked_at timestamptz, last_success_at timestamptz, last_error text, config jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.asset_hub_assets (
 id uuid primary key default gen_random_uuid(), source_id uuid not null references public.asset_hub_sources(id), source_asset_id text not null,
 name text not null, description text, category text not null default 'uncategorized', media_type text not null default 'unknown',
 tags text[] not null default '{}', preview_url text, source_url text not null, download_url text, license_name text, license_url text,
 attribution_required boolean, attribution_text text, redistribution_allowed boolean,
 availability_status text not null default 'active' check (availability_status in ('active','unavailable','removed','license_review','expired')),
 metadata jsonb not null default '{}'::jsonb, first_seen_at timestamptz not null default now(), last_seen_at timestamptz not null default now(),
 last_verified_at timestamptz, source_updated_at timestamptz, unavailable_since timestamptz, updated_at timestamptz not null default now(),
 unique(source_id,source_asset_id)
);
create index if not exists asset_hub_assets_active_category_idx on public.asset_hub_assets(category,media_type) where availability_status='active';
create index if not exists asset_hub_assets_source_seen_idx on public.asset_hub_assets(source_id,last_seen_at);
create index if not exists asset_hub_assets_name_idx on public.asset_hub_assets(name);

create table if not exists public.asset_hub_discovery_runs (
 id uuid primary key default gen_random_uuid(), source_id uuid references public.asset_hub_sources(id),
 trigger_type text not null default 'manual' check(trigger_type in ('manual','scheduled','retry')),
 status text not null default 'running' check(status in ('running','succeeded','partial','failed')),
 discovered_count integer not null default 0, inserted_count integer not null default 0, updated_count integer not null default 0,
 unavailable_count integer not null default 0, error_count integer not null default 0, started_at timestamptz not null default now(),
 finished_at timestamptz, details jsonb not null default '{}'::jsonb
);
create table if not exists public.asset_hub_settings (
 id boolean primary key default true check(id), discovery_secret_hash text not null, updated_at timestamptz not null default now()
);
alter table public.asset_hub_sources enable row level security;
alter table public.asset_hub_assets enable row level security;
alter table public.asset_hub_discovery_runs enable row level security;
alter table public.asset_hub_settings enable row level security;
create policy "Public can read enabled asset sources" on public.asset_hub_sources for select to anon,authenticated using(enabled=true);
create policy "Public can read active assets" on public.asset_hub_assets for select to anon,authenticated using(availability_status='active');
revoke all on public.asset_hub_discovery_runs,public.asset_hub_settings from anon,authenticated;
grant select on public.asset_hub_sources,public.asset_hub_assets to anon,authenticated;

insert into public.asset_hub_sources(slug,name,adapter,base_url,config)
values('poly-haven','Poly Haven','polyhaven','https://api.polyhaven.com','{"asset_types":["hdris","textures","models"]}'::jsonb)
on conflict(slug) do nothing;

-- Provision the one-time discovery secret separately in Supabase Vault before scheduling.
-- The deployed function compares its SHA-256 digest to asset_hub_settings.discovery_secret_hash.
-- Do not place the plaintext secret in source control.
select cron.schedule('givegigs-asset-hub-discovery-daily','17 2 * * *',$job$
 select net.http_post(
  url:='https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-discovery',
  headers:=jsonb_build_object('Content-Type','application/json','x-discovery-secret',(select decrypted_secret from vault.decrypted_secrets where name='asset-hub-discovery' limit 1)),
  body:=jsonb_build_object('trigger','scheduled'),timeout_milliseconds:=60000
 );
$job$);
