-- Register live ambientCG and Quaternius discovery sources and daily refresh jobs.
-- Discovery credentials are read from Supabase Vault; no plaintext secrets are stored here.

insert into public.asset_hub_sources(slug,name,adapter,base_url,enabled,poll_interval_hours,config)
values
 ('ambientcg','ambientCG','ambientcg-v3','https://ambientcg.com',true,24,
  '{"api":"v3","license":"CC0 1.0","asset_types":["material","hdri","3d-model","decal","atlas","plain-image","terrain"]}'::jsonb),
 ('quaternius-verified-packs','Quaternius Verified CC0 Packs','quaternius-pack-pages','https://quaternius.com',true,24,
  '{"official_pages_checked":8,"external_only":true,"license_gate":"CC0 verified on each individual pack page","focus":["characters","vehicles","zombies","animation","enemies"]}'::jsonb)
on conflict(slug) do update set
 name=excluded.name,adapter=excluded.adapter,base_url=excluded.base_url,enabled=true,
 poll_interval_hours=excluded.poll_interval_hours,config=public.asset_hub_sources.config || excluded.config,updated_at=now();

select cron.unschedule(jobid) from cron.job where jobname in ('givegigs-ambientcg-discovery-daily','givegigs-quaternius-discovery-daily');

select cron.schedule('givegigs-ambientcg-discovery-daily','47 3 * * *',$job$
 select net.http_post(
  url:='https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-discovery-ambientcg',
  headers:=jsonb_build_object('Content-Type','application/json','x-discovery-secret',(select decrypted_secret from vault.decrypted_secrets where name='asset-hub-discovery' limit 1)),
  body:=jsonb_build_object('trigger','scheduled'),timeout_milliseconds:=120000
 );
$job$);

select cron.schedule('givegigs-quaternius-discovery-daily','17 4 * * *',$job$
 select net.http_post(
  url:='https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-discovery-quaternius',
  headers:=jsonb_build_object('Content-Type','application/json','x-discovery-secret',(select decrypted_secret from vault.decrypted_secrets where name='asset-hub-discovery' limit 1)),
  body:=jsonb_build_object('trigger','scheduled'),timeout_milliseconds:=90000
 );
$job$);
