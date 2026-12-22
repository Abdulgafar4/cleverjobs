-- Intentionally empty. This used to schedule fetch-external-jobs with placeholder
-- PROJECT_REF / SERVICE_ROLE_KEY values, which could never work and would have
-- committed a service-role key. Schedule the function from the Supabase dashboard
-- (Integrations > Cron) with an x-cron-secret header instead.
select 1;
