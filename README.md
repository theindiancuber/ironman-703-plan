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
