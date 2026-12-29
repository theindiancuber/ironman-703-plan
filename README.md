# ironman-703-plan

Shared training app for IRONMAN 70.3 Calgary (Sun Jul 25, 2027), for two people.
Sign in with an emailed link or code; only invited emails can see anything.

## Run it locally
```bash
npm install
npm run dev
```
Add `?demo` to the URL for fake data with no login. Without it, the local site talks to the **live** database.
`?demo&today=2027-03-01` sets the date, in the demo only.

```bash
npm test        # the counting rules, checked against the Home Screen widget too
```

## How it's built
- `src/`: React + Vite + Tailwind app. `src/lib/plan.ts` is the training plan.
- `src/lib/stats.ts`: every count, percentage and session state. `public/widget.js` repeats the week rules, and `tests/widget.test.js` fails if the two disagree.
- `supabase/migrations/`: database setup (login allowlist, workouts, check-ins). Applied in Supabase.
- `.github/workflows/deploy.yml`: builds and deploys to GitHub Pages on every push to `main`.
- `tools/garmin/`: puts the plan on a Garmin watch and pulls training data back. See its README.
- `archive/`: the original one-file site.
- `public/widget.js`: the iPhone Home Screen widget (Scriptable). Each person copies a short loader from Settings > Home Screen widget; it downloads this file every run, so edits here reach the widget on their own. It reads `plan.json` and `widget_summary` (see `supabase/migrations/2026-12-28_widget.sql`).

## Who can sign in
Emails live only in the database (table `public.members`), never in this repo.
To add someone, run in Supabase > SQL Editor:
```sql
insert into public.members (email, person) values ('their@email.com', 'Stefano');
```

## Personal plan adjustments
The plan in `src/lib/plan.ts` is shared. One person's changes live in `public.plan_adjustments`
(see `supabase/migrations/2026-12-29_plan-adjustments.sql`), one row per person, date and session id (`sid`):
- `action = 'change'`: replace only the fields given (`t` title, `h` subtitle, `min`, `dist_m`, `items`, `minimum`, `sport`).
- `action = 'skip'`: drop that session for that person.
- `action = 'add'`: a new session (`sid` must be new for that day; needs `sport`, `t`, `min`).
- `note`: why, shown on the session ("Adjusted for you"). `made_by`: who changed it (`coach` by default).

`items` is a JSON array of `[label, text]` pairs written like the plan's, since the Garmin loader reads those texts to build watch steps.
The site, the widget and `garmin703 push`/`sync` all apply these rows. Every insert, edit and delete is copied to
`public.plan_adjustment_log` with old and new values. To undo, delete the row (or tap Undo on the session in the site).

## Calendar feed
`supabase/functions/calendar` serves a private ICS feed per person (`?k=` key made in Settings > Calendar),
with that person's adjustments and session times (`public.calendar_feeds`, see `2026-12-29_calendar-feed.sql`).
Deploy it with JWT verification off: calendar apps can't send a login, so the key is the check.

## How a week is counted
- The total is every required session in the week (6 on Lean, 7 on Middle), whatever day it is.
- Done lights 4 lights on the band, part done lights 2. The percentage is lit lights ÷ all lights.
- Holiday weeks (2 and 3): any logged version counts in full, and nothing is marked open.
- A workout with no plan link counts for an open session of the same sport in the same week (a moved session).
- A Garmin copy of a session already logged by hand is shown and counted once.

## Database changes waiting to be applied
`supabase/migrations/2026-12-29_garmin-keeps-your-edits.sql` stops the Garmin sync from overwriting notes and
edits, and keeps deleted Garmin workouts deleted. It was tested on a local Postgres with made-up rows and is
**not applied** to the live database. Until it is, the log form warns that a sync can replace edits.
