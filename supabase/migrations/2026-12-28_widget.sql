-- Home Screen widget (Scriptable on iPhone). Each person makes a widget key on the
-- site's settings page; the widget sends it to read that person's recent sessions.
-- Only the key's SHA-256 hash is stored. Making a new key replaces the old one.

create table if not exists public.widget_keys (
  person text primary key check (person in ('Parth', 'Stefano')),
  key_hash text not null unique,
  created_at timestamptz not null default now()
);
alter table public.widget_keys enable row level security; -- no policies: only the functions read it
revoke all on public.widget_keys from anon, authenticated;

-- Signed-in member: make (or replace) my widget key and return it once.
create or replace function public.create_widget_key()
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  who text := public.my_person();
  k text;
begin
  if who is null then
    raise exception 'Not invited' using errcode = '28000';
  end if;
  k := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.widget_keys (person, key_hash) values (who, encode(sha256(convert_to(k, 'UTF8')), 'hex'))
  on conflict (person) do update set key_hash = excluded.key_hash, created_at = now();
  return k;
end $$;
revoke all on function public.create_widget_key() from public, anon;
grant execute on function public.create_widget_key() to authenticated;

-- Widget: the key owner's level and their logs from the last 14 days (no notes, no numbers).
create or replace function public.widget_summary(p_key text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  who text;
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
        from public.workouts w
       where w.person = who and w.date >= (now() at time zone 'America/Toronto')::date - 14), '[]'::jsonb),
    'last_garmin', (select max(updated_at) from public.workouts where person = who and source = 'garmin')
  );
end $$;
revoke all on function public.widget_summary(text) from public;
grant execute on function public.widget_summary(text) to anon, authenticated;
