create extension if not exists pgcrypto;

create table if not exists public.asset_selection_sessions (
  id uuid primary key default gen_random_uuid(),
  project_name text not null check (char_length(project_name) between 1 and 120),
  project_brief text not null check (char_length(project_brief) between 1 and 2000),
  asset_ids text[] not null check (cardinality(asset_ids) between 1 and 100),
  approved_asset_ids text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'expired')),
  access_token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  reviewed_at timestamptz,
  decision_note text
);

create index if not exists asset_selection_sessions_status_expiry_idx
  on public.asset_selection_sessions (status, expires_at);

alter table public.asset_selection_sessions enable row level security;

-- All reads and writes go through the Edge Function using the server-side
-- service-role key. Browser clients must never access this table directly.
revoke all on table public.asset_selection_sessions from anon, authenticated;
