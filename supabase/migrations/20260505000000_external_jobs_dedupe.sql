-- fetch-external-jobs upserts on external_id, which needs a unique index.
-- NULLs are allowed to repeat, so employer-posted jobs (no external_id) are unaffected.
create unique index if not exists jobs_external_id_key on public.jobs (external_id);
drop index if exists public.jobs_external_id_idx;

-- Remove the hourly job from 20260126080000_schedule_cron.sql if it was ever applied:
-- it targeted a placeholder URL. Schedule the function from the Supabase dashboard instead.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'fetch-external-jobs-hourly';
  end if;
end $$;
