insert into public.asset_hub_sources
  (slug, name, adapter, base_url, enabled, poll_interval_hours, config)
values
  (
    'gobkit-cc0-characters',
    'Gobkit CC0 3D Characters',
    'asset-discovery-game-characters',
    'https://gobkit.com/api/free',
    true,
    24,
    '{"scope":"28 humanoid character packs plus the 8-model Minion Pack","formats":["glb"],"license_gate":"CC0 1.0 per pack and model"}'::jsonb
  ),
  (
    'kaykit-adventurers',
    'KayKit Adventurers CC0 Characters',
    'asset-discovery-game-characters',
    'https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0',
    true,
    168,
    '{"scope":"Free tier only: five official GLB character files","formats":["glb"],"license_gate":"official repository CC0 license"}'::jsonb
  ),
  (
    'vuena-free-characters',
    'Vuena Free Blocky Characters',
    'asset-discovery-game-characters',
    'https://vuena.itch.io/blocky-characters-free-sample',
    true,
    168,
    '{"scope":"Eight-character free CC0 sample pack only","formats":["glb","fbx"],"license_gate":"free sample CC0 only","binary_status":"archive extraction required"}'::jsonb
  )
on conflict (slug) do update
set name = excluded.name,
    adapter = excluded.adapter,
    base_url = excluded.base_url,
    enabled = true,
    poll_interval_hours = excluded.poll_interval_hours,
    config = excluded.config,
    updated_at = now();
