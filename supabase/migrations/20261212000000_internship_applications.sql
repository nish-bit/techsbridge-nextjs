-- TechsBridge internship applications.
-- Run this once in a new Supabase project (SQL editor, or `supabase db push`).
-- It creates the tables, row-level security, the private resume bucket and
-- the helpers the website uses. See README-careers.md for the full setup.

create extension if not exists pgcrypto;

-- Statuses -------------------------------------------------------------------
do $$ begin
  create type public.application_status as enum
    ('applied', 'under_review', 'shortlisted', 'interview', 'selected', 'rejected');
exception when duplicate_object then null; end $$;

-- Admins: only accounts listed here can see applications ----------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Admins can see the admin list" on public.admin_users;
create policy "Admins can see the admin list" on public.admin_users
  for select to authenticated using ((select public.is_admin()));

-- Applications -----------------------------------------------------------------
create table if not exists public.internship_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  position text not null
    check (position in ('sales-intern', 'web-developer-intern', 'app-developer-intern')),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 200 and email = lower(email) and email like '%_@_%._%'),
  phone text not null check (char_length(phone) between 7 and 30),
  college text not null check (char_length(college) between 2 and 160),
  degree text not null check (char_length(degree) between 2 and 120),
  current_year text not null check (char_length(current_year) between 1 and 40),
  skills text[] not null default '{}' check (cardinality(skills) between 1 and 20),
  linkedin_url text check (linkedin_url is null or (char_length(linkedin_url) <= 300 and linkedin_url like 'https://%')),
  github_url text check (github_url is null or (char_length(github_url) <= 300 and github_url like 'https://%')),
  portfolio_url text check (portfolio_url is null or (char_length(portfolio_url) <= 300 and portfolio_url like 'https://%')),
  motivation text not null check (char_length(motivation) between 50 and 2000),
  resume_path text not null unique,
  status public.application_status not null default 'applied',
  admin_notes text check (admin_notes is null or char_length(admin_notes) <= 4000),
  ip_hash text,
  constraint internship_applications_one_per_role unique (email, position)
);

create index if not exists internship_applications_created_at_idx
  on public.internship_applications (created_at desc);
create index if not exists internship_applications_position_status_idx
  on public.internship_applications (position, status);

alter table public.internship_applications enable row level security;

-- No public access at all. The website saves applications with the service
-- role key on the server, which bypasses these policies.
revoke all on public.internship_applications from anon;
revoke all on public.internship_applications from authenticated;
grant select on public.internship_applications to authenticated;
-- Admins may change only the status and their notes.
grant update (status, admin_notes) on public.internship_applications to authenticated;

drop policy if exists "Admins can read applications" on public.internship_applications;
create policy "Admins can read applications" on public.internship_applications
  for select to authenticated using ((select public.is_admin()));

drop policy if exists "Admins can update applications" on public.internship_applications;
create policy "Admins can update applications" on public.internship_applications
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Status history ---------------------------------------------------------------
create table if not exists public.application_status_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.internship_applications (id) on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  changed_by uuid references auth.users (id) on delete set null,
  changed_by_email text,
  changed_at timestamptz not null default now()
);

create index if not exists application_status_history_app_idx
  on public.application_status_history (application_id, changed_at desc);

alter table public.application_status_history enable row level security;
revoke all on public.application_status_history from anon, authenticated;
grant select on public.application_status_history to authenticated;

drop policy if exists "Admins can read status history" on public.application_status_history;
create policy "Admins can read status history" on public.application_status_history
  for select to authenticated using ((select public.is_admin()));

create or replace function public.track_application_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status then
    insert into public.application_status_history
      (application_id, from_status, to_status, changed_by, changed_by_email)
    values
      (new.id, old.status, new.status, (select auth.uid()), (select auth.jwt() ->> 'email'));
  end if;
  return new;
end;
$$;

revoke all on function public.track_application_update() from public;

drop trigger if exists internship_applications_track_update on public.internship_applications;
create trigger internship_applications_track_update
  before update on public.internship_applications
  for each row execute function public.track_application_update();

-- Rate limiting ----------------------------------------------------------------
create table if not exists public.apply_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists apply_attempts_ip_time_idx on public.apply_attempts (ip_hash, created_at desc);

alter table public.apply_attempts enable row level security;
revoke all on public.apply_attempts from anon, authenticated;

-- Records one attempt and returns false when this network has made more than
-- p_max_attempts in the last p_window_seconds. Only the server can call it.
create or replace function public.record_apply_attempt(
  p_ip_hash text,
  p_max_attempts integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_ip_hash));
  delete from public.apply_attempts where created_at < now() - interval '1 day';
  select count(*) into recent
    from public.apply_attempts
    where ip_hash = p_ip_hash
      and created_at > now() - make_interval(secs => p_window_seconds);
  if recent >= p_max_attempts then
    return false;
  end if;
  insert into public.apply_attempts (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

revoke all on function public.record_apply_attempt(text, integer, integer) from public, anon, authenticated;
grant execute on function public.record_apply_attempt(text, integer, integer) to service_role;

-- Resumes: a private bucket, PDF only, up to 4 MB ------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 4194304, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Admins may read resumes (the dashboard opens them with short-lived signed
-- links). Nobody else may list, read, add or change files in this bucket;
-- the website uploads with the service role key.
drop policy if exists "Admins can read resumes" on storage.objects;
create policy "Admins can read resumes" on storage.objects
  for select to authenticated
  using (bucket_id = 'resumes' and (select public.is_admin()));
