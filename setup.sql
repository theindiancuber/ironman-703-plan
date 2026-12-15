-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Replace TEAM_CODE below with your own secret team code first.
-- (The real code is never stored in this repo: it lives only in the link you share.)

create table if not exists public.logs (
  person text primary key,
  level text not null default 'lean',
  done jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.team_secret (code text primary key);

-- Row level security on, with no policies: nobody can read or write these
-- tables directly. Only the two functions below can, and they check the code.
alter table public.logs enable row level security;
alter table public.team_secret enable row level security;

insert into public.team_secret (code) values ('TEAM_CODE') on conflict do nothing;

create or replace function public.get_logs(team text)
returns setof public.logs language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from team_secret where code = team) then
    raise exception 'bad team code';
  end if;
  return query select * from logs;
end $$;

create or replace function public.save_log(team text, p text, lvl text, d jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from team_secret where code = team) then
    raise exception 'bad team code';
  end if;
  if p not in ('Parth', 'Stefano') then raise exception 'unknown person'; end if;
  if lvl not in ('lean', 'middle') then raise exception 'bad level'; end if;
  if pg_column_size(d) > 200000 then raise exception 'log too large'; end if;
  insert into logs (person, level, done, updated_at) values (p, lvl, d, now())
  on conflict (person) do update set level = excluded.level, done = excluded.done, updated_at = now();
end $$;

revoke all on function public.get_logs(text) from public;
revoke all on function public.save_log(text, text, text, jsonb) from public;
grant execute on function public.get_logs(text) to anon;
grant execute on function public.save_log(text, text, text, jsonb) to anon;
