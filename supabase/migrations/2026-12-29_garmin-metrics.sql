-- Daily Garmin health and fitness metrics, sent hourly by tools/garmin (`garmin703 sync`).
-- One row per person and date; re-sending a date updates it. Only Parth's data is accepted.
-- Health data is private: a signed-in member can read only their own rows (workouts are shared, these are not).

create table if not exists public.garmin_daily (
  person text not null default 'Parth' check (person = 'Parth'),
  date date not null,
  hrv_overnight_ms smallint, hrv_weekly_avg_ms smallint, hrv_5min_high_ms smallint,
  hrv_baseline_low_ms smallint, hrv_baseline_high_ms smallint, hrv_status text,
  resting_hr smallint, resting_hr_7d_avg smallint, min_hr smallint, max_hr smallint,
  sleep_s integer, sleep_score smallint, sleep_deep_s integer, sleep_light_s integer, sleep_rem_s integer,
  sleep_awake_s integer, nap_s integer, sleep_need_min smallint, sleep_start timestamptz, sleep_end timestamptz,
  readiness_morning smallint, readiness_latest smallint, readiness_level text, readiness_feedback text,
  recovery_time_min integer,
  acute_load numeric, chronic_load numeric, load_ratio numeric, load_ratio_status text,
  optimal_load_min numeric, optimal_load_max numeric, training_status text,
  body_battery_high smallint, body_battery_low smallint, body_battery_wake smallint, body_battery_latest smallint,
  body_battery_charged smallint, body_battery_drained smallint,
  stress_avg smallint, stress_max smallint, stress_rest_s integer, stress_low_s integer, stress_medium_s integer, stress_high_s integer,
  respiration_waking_avg numeric, respiration_sleep_avg numeric, respiration_low numeric, respiration_high numeric,
  spo2_avg numeric, spo2_low numeric, spo2_sleep_avg numeric,
  steps integer, step_goal integer, distance_m integer, floors_up numeric, active_kcal integer, total_kcal integer,
  intensity_moderate_min smallint, intensity_vigorous_min smallint,
  updated_at timestamptz not null default now(),
  primary key (person, date)
);

create table if not exists public.garmin_fitness (
  person text not null default 'Parth' check (person = 'Parth'),
  date date not null,
  vo2max_run numeric, vo2max_run_source text, vo2max_bike numeric,
  endurance_score integer, hill_score smallint, hill_strength_score smallint, hill_endurance_score smallint,
  lt_hr smallint, lt_pace_s_per_km smallint,
  race_5k_s integer, race_10k_s integer, race_half_s integer, race_marathon_s integer,
  updated_at timestamptz not null default now(),
  primary key (person, date)
);

create table if not exists public.garmin_body (
  person text not null default 'Parth' check (person = 'Parth'),
  date date not null,
  weight_kg numeric, bmi numeric, body_fat_pct numeric, body_water_pct numeric,
  muscle_mass_kg numeric, bone_mass_kg numeric, source text,
  updated_at timestamptz not null default now(),
  primary key (person, date)
);

comment on column public.garmin_daily.readiness_morning is 'Training Readiness at the first wake-up of the day';
comment on column public.garmin_daily.readiness_latest is 'Most recent Training Readiness that day (changes after workouts)';
comment on column public.garmin_daily.recovery_time_min is 'Recovery time left, in minutes, at the latest readiness reading';
comment on column public.garmin_daily.load_ratio is 'Acute:chronic load ratio as given by Garmin; empty until Garmin computes it';
comment on column public.garmin_fitness.vo2max_run is 'Only on dates Garmin updated it: use the latest non-null value';
comment on column public.garmin_fitness.vo2max_run_source is 'Garmin sport it was measured in, e.g. RUNNING or WALKING';
comment on column public.garmin_body.source is 'USER_SETTING = typed into the Garmin profile, not weighed';

do $$ declare t text; begin
  foreach t in array array['garmin_daily', 'garmin_fitness', 'garmin_body'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists own_read on public.%I', t);
    execute format('create policy own_read on public.%I for select to authenticated using (person = (select public.my_person()))', t);
  end loop;
end $$;

-- p_data: {"garmin_daily": [{"date": ..., column: value}], "garmin_fitness": [...], "garmin_body": [...]}
-- Only the columns present in a row are written, so a failed Garmin request never blanks stored values.
create or replace function public.import_garmin_metrics(p_key text, p_data jsonb)
returns integer language plpgsql security definer set search_path to '' as $$
declare who text; t text; r jsonb; cols text; vals text; sets text; n integer := 0;
begin
  select person into who from public.import_keys
   where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');
  if who is null then raise exception 'Unknown import key' using errcode = '28000'; end if;
  if who <> 'Parth' then raise exception 'Garmin metrics are only set up for Parth' using errcode = '42501'; end if;
  foreach t in array array['garmin_daily', 'garmin_fitness', 'garmin_body'] loop
    if jsonb_array_length(coalesce(p_data -> t, '[]')) > 400 then raise exception 'At most 400 rows per table'; end if;
    for r in select * from jsonb_array_elements(coalesce(p_data -> t, '[]')) loop
      select string_agg(quote_ident(a.attname), ', '), string_agg('x.' || quote_ident(a.attname), ', '),
             string_agg(format('%1$I = excluded.%1$I', a.attname), ', ')
        into cols, vals, sets
        from pg_catalog.pg_attribute a
       where a.attrelid = format('public.%I', t)::regclass and a.attnum > 0 and not a.attisdropped
         and a.attname not in ('person', 'date', 'updated_at') and r ? a.attname::text;
      continue when cols is null;
      execute format('insert into public.%1$I (person, date, %2$s) select $1, x.date, %3$s
                        from jsonb_populate_record(null::public.%1$I, $2) x
                      on conflict (person, date) do update set %4$s, updated_at = now()', t, cols, vals, sets)
        using who, r;
      n := n + 1;
    end loop;
  end loop;
  return n;
end $$;
revoke all on function public.import_garmin_metrics(text, jsonb) from public;
grant execute on function public.import_garmin_metrics(text, jsonb) to anon, authenticated;
