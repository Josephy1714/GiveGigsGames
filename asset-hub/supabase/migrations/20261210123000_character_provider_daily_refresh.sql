select cron.schedule(
  'givegigs-asset-hub-character-sources-daily',
  '37 2 * * *',
  $job$
    select net.http_post(
      url := 'https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-discovery-game-characters',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-discovery-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'asset-hub-discovery' limit 1)
      ),
      body := jsonb_build_object('trigger', 'scheduled'),
      timeout_milliseconds := 110000
    );
  $job$
);
