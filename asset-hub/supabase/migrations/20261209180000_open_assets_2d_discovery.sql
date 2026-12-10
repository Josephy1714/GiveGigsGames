insert into public.asset_hub_sources (slug, name, adapter, base_url, enabled, poll_interval_hours, config)
values (
  'open-assets-archive',
  'Open Assets Archive — CC0 2D sprites and tilesets',
  'open-assets-archive',
  'https://github.com/openassetsarchive/open-assets',
  true,
  24,
  '{"catalog":"all-assets.json","packs":"packs.json","license_gate":"asset and pack must both declare CC0","scope":["sprite","sprite-sheet","tileset"]}'::jsonb
)
on conflict (slug) do update set
  name = excluded.name,
  adapter = excluded.adapter,
  base_url = excluded.base_url,
  enabled = true,
  poll_interval_hours = excluded.poll_interval_hours,
  config = public.asset_hub_sources.config || excluded.config,
  updated_at = now();

insert into public.asset_hub_asset_types (slug, label, media_type, description, target_count, priority, search_terms)
values
  ('2d-characters', '2D Characters & Sprite Sheets', '2d', 'Playable heroes, NPCs, enemies, bosses and character sprite sheets across pixel, hand-drawn, anime and silhouette styles.', 1000, 1, array['2d character','sprite sheet','ninja','assassin','samurai','shadow warrior','hero','villain','npc','boss','fighter','pixel art','anime','silhouette']),
  ('2d-shadow-warriors', 'Shadow Warriors & Ninja Characters', '2d', 'Ninja, shinobi, samurai, assassins, ronin and dark silhouette fighters for side-scrollers and action games.', 500, 1, array['ninja','shinobi','samurai','assassin','ronin','shadow','silhouette','katana','side-scroller','platformer']),
  ('2d-dark-fantasy', '2D Dark Fantasy Characters', '2d', 'Dark fantasy heroes, skeletons, demons, monsters, spirits and boss characters.', 500, 1, array['dark fantasy','skeleton','demon','monster','spirit','dragon','boss','undead']),
  ('2d-anime-stylized', 'Anime & Stylised 2D Characters', '2d', 'Anime, manga, cartoon and stylised playable characters and enemies.', 500, 2, array['anime','manga','cartoon','stylized','hero','villain','fighter']),
  ('2d-pixel-art', 'Pixel Art Characters', '2d', 'Pixel-art heroes, NPCs, enemies and sprite animation sheets.', 1000, 1, array['pixel art','8-bit','16-bit','sprite sheet','idle','walk','run','attack','jump']),
  ('2d-side-scroller', '2D Side-Scroller Assets', '2d', 'Side-view and platformer characters, enemies, backgrounds and tilesets.', 1000, 1, array['side-scroller','platformer','side view','run','jump','attack','background','tileset']),
  ('2d-top-down', '2D Top-Down & Isometric Characters', '2d', 'Top-down and isometric characters with directional sprites and compatible tilesets.', 1000, 2, array['top-down','isometric','four-direction','overhead','rpg','tileset']),
  ('3d-realistic-humans', 'Realistic 3D Human Characters', '3d', 'Contemporary realistic human characters, playable heroes, civilians and NPCs.', 500, 1, array['realistic human','photorealistic','rigged human','civilian','npc','avatar']),
  ('3d-stylized-characters', 'Stylised 3D Characters', '3d', 'Stylised, cartoon, fantasy, anime-inspired 3D characters and creatures.', 500, 2, array['stylized character','cartoon','fantasy hero','anime inspired','creature','rigged'])
on conflict (slug) do update set
  label = excluded.label,
  media_type = excluded.media_type,
  description = excluded.description,
  target_count = excluded.target_count,
  priority = excluded.priority,
  search_terms = excluded.search_terms,
  updated_at = now();
