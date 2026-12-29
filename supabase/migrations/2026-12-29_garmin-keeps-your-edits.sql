-- Garmin sync keeps what you typed. NOT APPLIED YET: run it in Supabase > SQL Editor when you are ready.
-- Before this, every sync rewrote notes, distance and time on a Garmin workout, and a deleted Garmin
-- workout came back at the next sync.
-- After this:
--   * The Garmin activity name goes to its own column (garmin_name). The import never writes notes again.
--   * Once a signed-in person edits a Garmin workout, the import stops changing its date, sport, plan link,
--     distance and time. Heart rate and elevation still refresh.
--   * A Garmin workout a person deletes stays deleted.
-- Existing rows are not rewritten: notes already holding a Garmin activity name stay as they are.
-- The site needs no change for this; it works before and after.

alter table public.workouts add column if not exists garmin_name text;
alter table public.workouts add column if not exists edited_at timestamptz;

create table if not exists public.garmin_removed (
  person text not null check (person in ('Parth', 'Stefano')),
  external_id text not null,
  removed_at timestamptz not null default now(),
  primary key (person, external_id)
);
alter table public.garmin_removed enable row level security; -- no policies: only the functions below use it
revoke all on public.garmin_removed from anon, authenticated;

-- Marks a row as edited by a person, and remembers Garmin workouts a person deletes.
-- The import sets app.garmin_import for its own transaction, so its writes are not counted as edits.
create or replace function public.workouts_track_edits()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('app.garmin_import', true), '') = '1' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    new.edited_at := now();
    return new;
  end if;
  if old.source = 'garmin' and old.external_id is not null then
    insert into public.garmin_removed (person, external_id) values (old.person, old.external_id)
    on conflict do nothing;
  end if;
  return old;
end $$;
drop trigger if exists workouts_track_edits on public.workouts;
create trigger workouts_track_edits before update or delete on public.workouts
  for each row execute function public.workouts_track_edits();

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
  perform set_config('app.garmin_import', '1', true);
  for r in select * from jsonb_array_elements(p_rows) loop
    -- a workout the person deleted stays deleted
    if exists (select 1 from public.garmin_removed g where g.person = who and g.external_id = r ->> 'external_id') then
      continue;
    end if;
    sid := nullif(r ->> 'planned_sid', '');
    if sid is not null and exists (
      select 1 from public.workouts w
       where w.person = who and w.date = (r ->> 'date')::date and w.planned_sid = sid
         and not (w.source = 'garmin' and w.external_id = r ->> 'external_id')
    ) then
      sid := null;
    end if;
    insert into public.workouts as w
      (person, date, sport, planned_sid, status, distance_m, duration_s, avg_hr, max_hr, elevation_m, garmin_name, source, external_id)
    values (
      who, (r ->> 'date')::date, r ->> 'sport', sid, 'done',
      (r ->> 'distance_m')::numeric, (r ->> 'duration_s')::integer,
      (r ->> 'avg_hr')::smallint, (r ->> 'max_hr')::smallint, (r ->> 'elevation_m')::numeric,
      left(r ->> 'notes', 200), 'garmin', r ->> 'external_id')
    on conflict (source, external_id) do update set
      garmin_name = excluded.garmin_name,
      avg_hr = excluded.avg_hr, max_hr = excluded.max_hr, elevation_m = excluded.elevation_m,
      -- only while nobody has edited the row by hand:
      date = case when w.edited_at is null then excluded.date else w.date end,
      sport = case when w.edited_at is null then excluded.sport else w.sport end,
      planned_sid = case when w.edited_at is null then excluded.planned_sid else w.planned_sid end,
      distance_m = case when w.edited_at is null then excluded.distance_m else w.distance_m end,
      duration_s = case when w.edited_at is null then excluded.duration_s else w.duration_s end,
      updated_at = now()
    where w.person = who;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.import_workouts(text, jsonb) from public;
grant execute on function public.import_workouts(text, jsonb) to anon, authenticated;
