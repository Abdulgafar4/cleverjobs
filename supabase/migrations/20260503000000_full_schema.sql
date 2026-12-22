-- ============================================================
-- Full schema: profiles, companies, jobs (extended), applications, saved_jobs
-- ============================================================

-- ── profiles ────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  user_type text check (user_type in ('jobseeker', 'employer')) not null,
  email text,
  first_name text,
  last_name text,
  avatar_url text,
  location text,
  phone text,
  onboarding_completed boolean default false,

  -- jobseeker
  title text,
  bio text,
  skills text[],
  linkedin_url text,
  portfolio_url text,
  resume_url text,

  -- employer
  company_name text,
  industry text,
  company_size text,
  company_website text,
  company_description text,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- auto-create profile on sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, user_type, first_name, last_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'user_type', 'jobseeker'),
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── companies ────────────────────────────────────────────────
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  name text not null,
  description text,
  website text,
  location text,
  industry text,
  founded text,
  size text,
  logo_url text,
  cover_image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.companies enable row level security;

create policy "companies_select_all" on public.companies
  for select using (true);

create policy "companies_insert_owner" on public.companies
  for insert with check (auth.uid() = owner_id);

create policy "companies_update_owner" on public.companies
  for update using (auth.uid() = owner_id);

create policy "companies_delete_owner" on public.companies
  for delete using (auth.uid() = owner_id);

-- ── jobs (extend existing table) ────────────────────────────
-- Add employer ownership + status columns if they don't exist yet
do $$
begin
  if not exists (select 1 from information_schema.columns where table_name='jobs' and column_name='employer_id') then
    alter table public.jobs add column employer_id uuid references auth.users(id) on delete set null;
  end if;
  if not exists (select 1 from information_schema.columns where table_name='jobs' and column_name='company_id') then
    alter table public.jobs add column company_id uuid references public.companies(id) on delete set null;
  end if;
  if not exists (select 1 from information_schema.columns where table_name='jobs' and column_name='status') then
    alter table public.jobs add column status text check (status in ('active','paused','closed')) default 'active';
  end if;
  if not exists (select 1 from information_schema.columns where table_name='jobs' and column_name='applicants_count') then
    alter table public.jobs add column applicants_count integer default 0;
  end if;
end $$;

-- Drop the old service-role-only write policy and replace with employer-owned policies
drop policy if exists "Service role can manage jobs" on public.jobs;

create policy "jobs_insert_employer" on public.jobs
  for insert with check (auth.uid() = employer_id);

create policy "jobs_update_employer" on public.jobs
  for update using (auth.uid() = employer_id);

create policy "jobs_delete_employer" on public.jobs
  for delete using (auth.uid() = employer_id);

-- ── applications ─────────────────────────────────────────────
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade not null,
  applicant_id uuid references auth.users(id) on delete cascade not null,
  full_name text not null,
  email text not null,
  phone text,
  cover_letter text,
  resume_url text,
  status text check (status in ('applied','under-review','interview','offer','rejected')) default 'applied',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (job_id, applicant_id)
);

alter table public.applications enable row level security;

-- applicants see their own applications
create policy "applications_select_applicant" on public.applications
  for select using (auth.uid() = applicant_id);

create policy "applications_insert_applicant" on public.applications
  for insert with check (auth.uid() = applicant_id);

-- employers see applications for their jobs
create policy "applications_select_employer" on public.applications
  for select using (
    exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.employer_id = auth.uid()
    )
  );

-- employers can update status on their applications
create policy "applications_update_employer" on public.applications
  for update using (
    exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.employer_id = auth.uid()
    )
  );

-- increment applicants_count when a new application is inserted
create or replace function public.increment_applicants_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.jobs set applicants_count = applicants_count + 1 where id = new.job_id;
  return new;
end;
$$;

drop trigger if exists on_application_created on public.applications;
create trigger on_application_created
  after insert on public.applications
  for each row execute procedure public.increment_applicants_count();

-- ── saved_jobs ───────────────────────────────────────────────
create table if not exists public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  job_id uuid references public.jobs(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique (user_id, job_id)
);

alter table public.saved_jobs enable row level security;

create policy "saved_jobs_select_own" on public.saved_jobs
  for select using (auth.uid() = user_id);

create policy "saved_jobs_insert_own" on public.saved_jobs
  for insert with check (auth.uid() = user_id);

create policy "saved_jobs_delete_own" on public.saved_jobs
  for delete using (auth.uid() = user_id);
