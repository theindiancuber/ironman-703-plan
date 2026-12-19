-- Garmin import: the garmin703 tool (tools/garmin) uploads activities with a
-- per-person import key. Only the key's SHA-256 hash is stored here; the key
-- itself lives in that person's tools/garmin/.env.
--   insert into public.import_keys (person, key_hash) values ('Parth', '<sha256 hex of the key>');

alter table public.workouts drop constraint if exists workouts_source_check;
alter table public.workouts add constraint workouts_source_check
  check (source in ('manual', 'strava', 'health', 'garmin'));

create table if not exists public.import_keys (
  person text primary key check (person in ('Parth', 'Stefano')),
  key_hash text not null unique,
  created_at timestamptz not null default now()
);
alter table public.import_keys enable row level security; -- no policies: only the function reads it
revoke all on public.import_keys from anon, authenticated;

-- Upserts Garmin activities for the key's owner. Each row: external_id, date,
-- sport, planned_sid, distance_m, duration_s, avg_hr, max_hr, elevation_m, notes.
-- A session the person already logged by hand keeps its manual log: the Garmin
-- copy is then stored without planned_sid, so it doesn't count twice.
create or replace function public.import_workouts(p_key text, p_rows jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare
  who text;
  r jsonb;
  sid text;
  n integer := 0;
begin
  select person into who from public.import_keys
   where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');
  if who is null then
    raise exception 'Unknown import key' using errcode = '28000';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
    raise exception 'Rows must be an array of at most 500';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    sid := nullif(r ->> 'planned_sid', '');
    if sid is not null and exists (
      select 1 from public.workouts w
       where w.person = who and w.date = (r ->> 'date')::date and w.planned_sid = sid
         and not (w.source = 'garmin' and w.external_id = r ->> 'external_id')
    ) then
      sid := null;
    end if;
    insert into public.workouts as w
      (person, date, sport, planned_sid, status, distance_m, duration_s, avg_hr, max_hr, elevation_m, notes, source, external_id)
    values (
      who, (r ->> 'date')::date, r ->> 'sport', sid, 'done',
      (r ->> 'distance_m')::numeric, (r ->> 'duration_s')::integer,
      (r ->> 'avg_hr')::smallint, (r ->> 'max_hr')::smallint, (r ->> 'elevation_m')::numeric,
      left(r ->> 'notes', 2000), 'garmin', r ->> 'external_id')
    on conflict (source, external_id) do update set
      date = excluded.date, sport = excluded.sport, planned_sid = excluded.planned_sid,
      distance_m = excluded.distance_m, duration_s = excluded.duration_s,
      avg_hr = excluded.avg_hr, max_hr = excluded.max_hr, elevation_m = excluded.elevation_m,
      notes = excluded.notes, updated_at = now()
    where w.person = who;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.import_workouts(text, jsonb) from public;
grant execute on function public.import_workouts(text, jsonb) to anon, authenticated;
