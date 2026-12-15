-- Phase 1: email login + workout logging.
-- Who may sign in lives in public.members (email -> person). Emails are added
-- with SQL in the Supabase dashboard, never committed to this public repo:
--   insert into public.members (email, person) values ('someone@example.com', 'Stefano');

create table if not exists public.members (
  email text primary key check (email = lower(email)),
  person text not null unique check (person in ('Parth', 'Stefano'))
);
alter table public.members enable row level security; -- no policies: only functions read it

-- The person the signed-in user is, or null if their email is not invited.
create or replace function public.my_person()
returns text language sql stable security definer set search_path = public as $$
  select person from public.members where email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;
revoke all on function public.my_person() from public, anon;
grant execute on function public.my_person() to authenticated;

-- Optional: block sign-ups from emails that are not invited.
-- Turn on in Dashboard > Authentication > Hooks > "Before User Created".
create or replace function public.hook_invited_only(event jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.members where email = lower(event -> 'user' ->> 'email')) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'This app is invite-only.'));
end $$;
revoke all on function public.hook_invited_only(jsonb) from public, anon, authenticated;
grant execute on function public.hook_invited_only(jsonb) to supabase_auth_admin;
grant select on public.members to supabase_auth_admin;

create table if not exists public.settings (
  person text primary key check (person in ('Parth', 'Stefano')),
  level text not null default 'lean' check (level in ('lean', 'middle')),
  updated_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  person text not null check (person in ('Parth', 'Stefano')),
  date date not null check (date >= '2026-12-01' and date <= '2027-12-31'),
  sport text not null check (sport in ('swim', 'bike', 'run', 'strength', 'other')),
  planned_sid text check (char_length(planned_sid) <= 20),
  status text not null default 'done' check (status in ('done', 'partial', 'skipped')),
  distance_m numeric check (distance_m >= 0 and distance_m < 400000),
  duration_s integer check (duration_s >= 0 and duration_s < 86400),
  rpe smallint check (rpe between 1 and 10),
  feel smallint check (feel between 1 and 5),
  notes text check (char_length(notes) <= 2000),
  source text not null default 'manual' check (source in ('manual', 'strava', 'health')),
  external_id text,
  avg_hr smallint, max_hr smallint, elevation_m numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);
create index if not exists workouts_person_date on public.workouts (person, date);

create table if not exists public.checkins (
  person text not null check (person in ('Parth', 'Stefano')),
  date date not null,
  sleep smallint check (sleep between 1 and 5),
  energy smallint check (energy between 1 and 5),
  soreness smallint check (soreness between 1 and 5),
  mood smallint check (mood between 1 and 5),
  note text check (char_length(note) <= 1000),
  updated_at timestamptz not null default now(),
  primary key (person, date)
);

-- Row level security: invited members read everything; each edits only their own rows.
do $$
declare t text;
begin
  foreach t in array array['settings', 'workouts', 'checkins'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists team_read on public.%I', t);
    execute format('drop policy if exists own_insert on public.%I', t);
    execute format('drop policy if exists own_update on public.%I', t);
    execute format('drop policy if exists own_delete on public.%I', t);
    execute format('create policy team_read on public.%I for select to authenticated using ((select public.my_person()) is not null)', t);
    execute format('create policy own_insert on public.%I for insert to authenticated with check (person = (select public.my_person()))', t);
    execute format('create policy own_update on public.%I for update to authenticated using (person = (select public.my_person())) with check (person = (select public.my_person()))', t);
    execute format('create policy own_delete on public.%I for delete to authenticated using (person = (select public.my_person()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Live updates, so you see each other's workouts appear.
do $$
declare t text;
begin
  foreach t in array array['settings', 'workouts', 'checkins'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
