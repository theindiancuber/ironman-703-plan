# Garmin sync (garmin703)

Puts the 70.3 Calgary plan on a Garmin watch and pulls training data back.
It reads the same sessions as the site, from `plan.json` (built by `vite.config.ts`).

## Set up (once, on the Mac)
```bash
cd tools/garmin
uv sync                     # installs the tool
cp .env.example .env        # optional: put your Garmin email + password here
uv run garmin703 login      # signs in, asks for a 2FA code if you use one
```
The login token is saved in `~/.garminconnect`, so the password is only needed once.
`.env`, `data/` and `fit-out/` are git-ignored. This repo is public: never commit them.

## Use it
| Command | What it does |
| --- | --- |
| `uv run garmin703 push --weeks 2` | Loads the next 2 weeks into Garmin Connect and its calendar. The watch gets them on the next phone sync. Re-running replaces them. |
| `uv run garmin703 fit --weeks 2` | Writes `.fit` workout files to `fit-out/`. Copy them to `GARMIN/NewFiles` on the watch with OpenMTP (USB). |
| `uv run garmin703 pull --days 7` | Downloads activities, sleep, HRV and Training Readiness, and compares them to the plan. |
| `uv run garmin703 sync --days 7` | Sends your Garmin activities to the website. Each one ticks off the planned session for that day and sport, shown as "From Garmin". Re-running updates them, never duplicates. Also sends daily health and fitness metrics (below). |
| `uv run garmin703 read-fit FOLDER` | Summarises activity `.fit` files copied off the watch (`GARMIN/Activity`). |

## Website import key (for `sync`)
`sync` signs uploads with a private key, so nobody else can post workouts as you.
The key goes in `.env` as `SITE_IMPORT_KEY`; the database stores only its SHA-256 hash
(`public.import_keys`, see `supabase/migrations/2026-12-19_garmin-import.sql`).
```bash
KEY=$(openssl rand -hex 24) && echo "SITE_IMPORT_KEY=$KEY" >> .env && printf %s "$KEY" | shasum -a 256 | cut -d' ' -f1
```
Then run in Supabase > SQL Editor, with the hash it printed:
`insert into public.import_keys (person, key_hash) values ('Parth', '<hash>');`

Add `--pool 50` to `push` or `fit` for a 50 m pool.

## Health and fitness metrics
Each `sync` also fills three tables, one row per `date`, through `import_garmin_metrics`
(`supabase/migrations/2026-12-29_garmin-metrics.sql`). Only Parth's data is accepted, and only Parth can read it on the site.
- `garmin_daily`: HRV, resting HR, sleep, Training Readiness, load, recovery time, Body Battery, stress, respiration, Pulse Ox, steps, intensity minutes
- `garmin_fitness`: VO2 max, Endurance Score, Hill Score, lactate threshold, race predictions
- `garmin_body`: weight and body composition

If the Mac was off, the next run fills the gap, up to 30 days. Backfill by hand with `uv run garmin703 sync --days 30`.

## Notes
- Garmin Connect has no public API for individuals. This uses the unofficial
  [`garminconnect`](https://github.com/cyberjunky/python-garminconnect) library, so a Garmin change can break it.
- Long rides target heart rate Zone 2. Bricks become two workouts on the same day: the ride, then the run.
- Some Tuesday blocks in the plan add up to a few minutes more than the planned time. There, the cool-down ends when you press Lap.
