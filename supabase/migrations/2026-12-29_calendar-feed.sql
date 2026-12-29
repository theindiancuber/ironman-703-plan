-- Private calendar feed (ICS) per person, served by the `calendar` edge function
-- (supabase/functions/calendar). Google Calendar subscribes to the link and re-reads it,
-- so personal adjustments and time changes show up without re-importing.
-- times: the start time for each weekday's session, in Toronto time.

create table if not exists public.calendar_feeds (
  person text primary key check (person in ('Parth', 'Stefano')),
  key_hash text unique,
  times jsonb not null default '{"mon":"19:30","tue":"18:30","wed":"19:30","thu":"07:00","fri":"18:30","sat":"08:00","sun":"08:00"}',
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(times) = 'object')
);
alter table public.calendar_feeds enable row level security; -- no policies: only the functions read it
revoke all on public.calendar_feeds from anon, authenticated;

-- Signed-in member: make (or replace) my calendar link key; returned once.
create or replace function public.create_calendar_key()
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare who text := public.my_person(); k text;
begin
  if who is null then raise exception 'Not invited' using errcode = '28000'; end if;
  k := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.calendar_feeds (person, key_hash) values (who, encode(sha256(convert_to(k, 'UTF8')), 'hex'))
  on conflict (person) do update set key_hash = excluded.key_hash, updated_at = now();
  return k;
end $$;

-- Signed-in member: read and set my session times (HH:MM per weekday).
create or replace function public.my_calendar_times()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select times from public.calendar_feeds where person = public.my_person()),
    '{"mon":"19:30","tue":"18:30","wed":"19:30","thu":"07:00","fri":"18:30","sat":"08:00","sun":"08:00"}'::jsonb)
$$;
create or replace function public.set_calendar_times(p_times jsonb)
returns void language plpgsql volatile security definer set search_path = public as $$
declare who text := public.my_person(); k text;
begin
  if who is null then raise exception 'Not invited' using errcode = '28000'; end if;
  if jsonb_typeof(p_times) <> 'object' then raise exception 'times must be an object'; end if;
  for k in select jsonb_object_keys(p_times) loop
    if k not in ('mon','tue','wed','thu','fri','sat','sun') or (p_times ->> k) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      raise exception 'Bad time for %', k;
    end if;
  end loop;
  insert into public.calendar_feeds (person, times) values (who, p_times)
  on conflict (person) do update set times = public.calendar_feeds.times || excluded.times, updated_at = now();
end $$;

-- Edge function: everything the feed needs for the key's owner.
create or replace function public.calendar_data(p_key text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f public.calendar_feeds;
begin
  select * into f from public.calendar_feeds
   where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');
  if f.person is null then raise exception 'Unknown calendar key' using errcode = '28000'; end if;
  return jsonb_build_object(
    'person', f.person,
    'times', f.times,
    'level', coalesce((select level from public.settings where person = f.person), 'lean'),
    'adjustments', coalesce((select jsonb_agg(to_jsonb(a) - 'made_by' - 'created_at' order by a.date)
      from public.plan_adjustments a where a.person = f.person and a.date >= (now() at time zone 'America/Toronto')::date - 14), '[]'::jsonb));
end $$;

revoke all on function public.create_calendar_key() from public, anon;
revoke all on function public.my_calendar_times() from public, anon;
revoke all on function public.set_calendar_times(jsonb) from public, anon;
revoke all on function public.calendar_data(text) from public;
grant execute on function public.create_calendar_key() to authenticated;
grant execute on function public.my_calendar_times() to authenticated;
grant execute on function public.set_calendar_times(jsonb) to authenticated;
grant execute on function public.calendar_data(text) to anon, authenticated;
