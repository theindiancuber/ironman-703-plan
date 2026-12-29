-- Personal plan adjustments: changes to one person's sessions on top of the shared plan
-- (src/lib/plan.ts). Changing Parth's sessions never changes Stefano's.
-- action: 'change' edits the planned session with this sid on that date (only the fields given),
--         'skip' removes it, 'add' adds a new session (needs sport, t and min).
-- items is a JSON array of [label, text] pairs, written like the plan's, e.g.
--   [["Warm-up","200 m easy"],["Main set","6 × 50 m, 20 s rest"]]
-- because the Garmin loader reads those texts to build the watch workout.
-- Every insert, edit and delete is copied to plan_adjustment_log with old and new values.
-- To undo a change, delete its row (the log keeps it).

create table if not exists public.plan_adjustments (
  id uuid primary key default gen_random_uuid(),
  person text not null check (person in ('Parth', 'Stefano')),
  date date not null check (date >= '2026-12-14' and date <= '2027-07-31'),
  sid text not null check (char_length(sid) between 1 and 20),
  action text not null default 'change' check (action in ('change', 'skip', 'add')),
  sport text check (sport in ('swim', 'bike', 'run', 'strength', 'other')),
  t text check (char_length(t) <= 80),
  h text check (char_length(h) <= 120),
  min integer check (min between 0 and 600),
  dist_m integer check (dist_m between 0 and 200000),
  items jsonb check (items is null or jsonb_typeof(items) = 'array'),
  minimum text check (char_length(minimum) <= 300),
  note text check (char_length(note) <= 500),
  made_by text not null default 'coach' check (char_length(made_by) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (person, date, sid),
  check (action <> 'add' or (sport is not null and t is not null and min is not null))
);
create index if not exists plan_adjustments_person_date on public.plan_adjustments (person, date);

create table if not exists public.plan_adjustment_log (
  id bigint generated always as identity primary key,
  adjustment_id uuid not null,
  person text not null,
  date date not null,
  sid text not null,
  op text not null check (op in ('insert', 'update', 'delete')),
  old jsonb,
  new jsonb,
  by text not null,
  at timestamptz not null default now()
);
create index if not exists plan_adjustment_log_person_date on public.plan_adjustment_log (person, date);

-- A signed-in member's own edits are stamped with their name; the coach (SQL) sets made_by itself.
create or replace function public.plan_adjustments_stamp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.my_person() is not null then new.made_by := public.my_person(); end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists plan_adjustments_stamp on public.plan_adjustments;
create trigger plan_adjustments_stamp before insert or update on public.plan_adjustments
  for each row execute function public.plan_adjustments_stamp();

create or replace function public.plan_adjustments_audit()
returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  insert into public.plan_adjustment_log (adjustment_id, person, date, sid, op, old, new, by)
  values (r.id, r.person, r.date, r.sid, lower(tg_op),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end,
          coalesce(public.my_person(), case when tg_op = 'DELETE' then old.made_by else new.made_by end, 'system'));
  return null;
end $$;
drop trigger if exists plan_adjustments_audit on public.plan_adjustments;
create trigger plan_adjustments_audit after insert or update or delete on public.plan_adjustments
  for each row execute function public.plan_adjustments_audit();

revoke all on function public.plan_adjustments_stamp() from public, anon, authenticated;
revoke all on function public.plan_adjustments_audit() from public, anon, authenticated;

-- Team reads everything; each person edits only their own. The coach writes as the database owner.
alter table public.plan_adjustments enable row level security;
alter table public.plan_adjustment_log enable row level security;
drop policy if exists team_read on public.plan_adjustments;
drop policy if exists own_insert on public.plan_adjustments;
drop policy if exists own_update on public.plan_adjustments;
drop policy if exists own_delete on public.plan_adjustments;
create policy team_read on public.plan_adjustments for select to authenticated using ((select public.my_person()) is not null);
create policy own_insert on public.plan_adjustments for insert to authenticated with check (person = (select public.my_person()));
create policy own_update on public.plan_adjustments for update to authenticated using (person = (select public.my_person())) with check (person = (select public.my_person()));
create policy own_delete on public.plan_adjustments for delete to authenticated using (person = (select public.my_person()));
drop policy if exists team_read on public.plan_adjustment_log;
create policy team_read on public.plan_adjustment_log for select to authenticated using ((select public.my_person()) is not null);
revoke all on public.plan_adjustments, public.plan_adjustment_log from anon;
grant select, insert, update, delete on public.plan_adjustments to authenticated;
grant select on public.plan_adjustment_log to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'plan_adjustments') then
    alter publication supabase_realtime add table public.plan_adjustments;
  end if;
end $$;

-- Garmin loader (tools/garmin): the import key owner's adjustments from a week ago onwards.
create or replace function public.import_plan_adjustments(p_key text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare who text;
begin
  select person into who from public.import_keys
   where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');
  if who is null then raise exception 'Unknown import key' using errcode = '28000'; end if;
  return coalesce((select jsonb_agg(to_jsonb(a) - 'made_by' - 'created_at' - 'updated_at' order by a.date)
    from public.plan_adjustments a where a.person = who and a.date >= (now() at time zone 'America/Toronto')::date - 7), '[]'::jsonb);
end $$;
revoke all on function public.import_plan_adjustments(text) from public;
grant execute on function public.import_plan_adjustments(text) to anon, authenticated;

-- Widget: add the key owner's adjustments around today.
create or replace function public.widget_summary(p_key text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  who text;
  d date := (now() at time zone 'America/Toronto')::date;
begin
  select person into who from public.widget_keys
   where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');
  if who is null then
    raise exception 'Unknown widget key' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'person', who,
    'level', coalesce((select level from public.settings where person = who), 'lean'),
    'logs', coalesce((
      select jsonb_agg(jsonb_build_object('date', w.date, 'sid', w.planned_sid, 'sport', w.sport, 'status', w.status, 'source', w.source) order by w.date)
        from public.workouts w where w.person = who and w.date >= d - 14), '[]'::jsonb),
    'adjustments', coalesce((
      select jsonb_agg(jsonb_build_object('date', a.date, 'sid', a.sid, 'action', a.action, 'sport', a.sport, 't', a.t, 'h', a.h, 'min', a.min, 'mid', false, 'note', a.note) order by a.date)
        from public.plan_adjustments a where a.person = who and a.date between d - 14 and d + 14), '[]'::jsonb),
    'last_garmin', (select max(updated_at) from public.workouts where person = who and source = 'garmin')
  );
end $$;
revoke all on function public.widget_summary(text) from public;
grant execute on function public.widget_summary(text) to anon, authenticated;
