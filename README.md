# ironman-703-plan

Shared training plan for IRONMAN 70.3 Calgary (Sun Jul 25, 2027), for two people.
Each person ticks off their own sessions; both can see each other's progress.

- `index.html`: the whole site (served by GitHub Pages).
- `setup.sql`: one-time Supabase database setup.

Logs are stored in Supabase. The publishable key in `index.html` is meant to be public:
the tables have row level security with no policies, and the only way in is through two
functions that check a team code. The team code is not in this repo: it is only in the
shared link (`?team=...`).
