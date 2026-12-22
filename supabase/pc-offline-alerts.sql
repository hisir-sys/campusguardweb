-- "School PC offline" phone alert. Run once in the Supabase SQL Editor, AFTER:
--   1. adding the CRON_SECRET environment variable in Vercel (any long random text) and redeploying;
--   2. replacing the two placeholders below: YOUR_SITE (e.g. https://campusguardweb.vercel.app) and the same secret.

alter table public.account_servers add column if not exists offline_notified_at timestamptz;

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('campusguard-offline-check')
where exists (select 1 from cron.job where jobname = 'campusguard-offline-check');

select cron.schedule(
  'campusguard-offline-check',
  '*/5 * * * *',
  $$ select net.http_post(
       url := 'YOUR_SITE/api/offline-check',
       headers := jsonb_build_object('x-cron-secret', 'YOUR_CRON_SECRET', 'content-type', 'application/json'),
       body := '{}'::jsonb
     ); $$
);
