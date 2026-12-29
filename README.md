# ironman-703-plan

Shared training app for IRONMAN 70.3 Calgary (Sun Jul 25, 2027), for two people.
Sign in with an emailed link or code; only invited emails can see anything.

## Run it locally
```bash
npm install
npm run dev
```
Add `?demo` to the URL for fake data with no login.

## How it's built
- `src/`: React + Vite + Tailwind app. `src/lib/plan.ts` is the training plan.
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
