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
| `uv run garmin703 read-fit FOLDER` | Summarises activity `.fit` files copied off the watch (`GARMIN/Activity`). |

Add `--pool 50` to `push` or `fit` for a 50 m pool.

## Notes
- Garmin Connect has no public API for individuals. This uses the unofficial
  [`garminconnect`](https://github.com/cyberjunky/python-garminconnect) library, so a Garmin change can break it.
- Long rides target heart rate Zone 2. Bricks become two workouts on the same day: the ride, then the run.
- Some Tuesday blocks in the plan add up to a few minutes more than the planned time. There, the cool-down ends when you press Lap.
