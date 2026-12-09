alter table public.asset_hub_settings
  add column if not exists worker_paused boolean not null default false,
  add column if not exists worker_paused_at timestamptz,
  add column if not exists worker_pause_reason text;
