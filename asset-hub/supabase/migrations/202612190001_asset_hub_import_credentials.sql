create table if not exists public.asset_hub_import_credentials (
  id boolean primary key default true check (id),
  token_sha256 text not null,
  updated_at timestamptz not null default now()
);
alter table public.asset_hub_import_credentials enable row level security;
revoke all on public.asset_hub_import_credentials from anon, authenticated;
