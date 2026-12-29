"""garmin703: the 70.3 Calgary plan on your Garmin, and your Garmin data back.

  garmin703 login             sign in once (saves a token, asks for a 2FA code if on)
  garmin703 push   [--weeks 2]  load upcoming sessions into Garmin Connect + its calendar
  garmin703 fit    [--weeks 2]  write .fit workout files to copy onto the watch by USB
  garmin703 pull   [--days 7]   download activities, sleep, HRV, readiness; compare to plan
  garmin703 read-fit FOLDER     summarise activity .fit files copied off the watch
  garmin703 sync   [--days 7]   send Garmin activities to the website, ticking off planned sessions,
                                plus daily health and fitness metrics (garmin_* tables)
"""

from __future__ import annotations

import argparse
import datetime as dt
import getpass
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

from dotenv import load_dotenv

from .steps import Workout, convert

HERE = Path(__file__).resolve().parent.parent
PLAN_URL = "https://theindiancuber.github.io/ironman-703-plan/plan.json"
LOCAL_PLAN = HERE.parent.parent / "dist" / "plan.json"  # after `npm run build`
TOKENS = os.path.expanduser(os.getenv("GARMINTOKENS", "~/.garminconnect"))
DATA = HERE / "data"


# ---------------------------------------------------------------- plan
def load_plan(src: str | None) -> dict:
    if src and not src.startswith("http"):
        return json.loads(Path(src).read_text())
    try:
        with urllib.request.urlopen(src or PLAN_URL, timeout=15) as r:
            return json.load(r)
    except Exception:
        if LOCAL_PLAN.exists():
            return json.loads(LOCAL_PLAN.read_text())
        raise SystemExit("Couldn't get the plan. Run `npm run build` in the repo, or pass --plan dist/plan.json.")


def load_adjustments() -> list[dict]:
    """This person's personal plan changes (public.plan_adjustments), read with the import key."""
    load_dotenv(HERE / ".env")
    key = os.getenv("SITE_IMPORT_KEY")
    if not key:
        return []
    req = urllib.request.Request(
        f"{SITE_URL}/rest/v1/rpc/import_plan_adjustments",
        data=json.dumps({"p_key": key}).encode(),
        headers={"apikey": SITE_KEY, "Authorization": f"Bearer {SITE_KEY}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.load(r) or []
    except Exception as e:  # the shared plan still works without them
        print(f"(Couldn't read your plan adjustments: {e})")
        return []


def apply_adjustments(plan: dict, adjs: list[dict]) -> dict:
    """Same rules as day() in src/lib/plan.ts: change, skip or add one person's sessions."""
    if not adjs:
        return plan
    days = {d["date"]: {**d, "sessions": [dict(s) for s in d["sessions"]]} for d in plan["days"]}
    for a in adjs:
        d = days.setdefault(a["date"], {"date": a["date"], "week": None, "phase": "", "sessions": []})
        ss, sid, act = d["sessions"], a["sid"], a.get("action", "change")
        if act == "skip":
            d["sessions"] = [s for s in ss if s["sid"] != sid]
            continue
        fields = {k: a[k] for k in ("sport", "t", "h", "min", "items", "minimum") if a.get(k) is not None}
        if a.get("dist_m") is not None:
            fields["distM"] = a["dist_m"]
        if a.get("min") is not None and a.get("h") is None:
            fields["h"] = f"{a['min']} min"
        if act == "add":
            ss.append({"sid": sid, "sport": "other", "t": "Extra session", "h": "", "min": 0, "items": [], "minimum": "", **fields})
        else:
            d["sessions"] = [{**s, **fields} if s["sid"] == sid else s for s in ss]
    return {**plan, "days": sorted(days.values(), key=lambda d: d["date"])}


def workouts_between(plan: dict, start: dt.date, end: dt.date) -> list[Workout]:
    out = []
    for d in plan["days"]:
        day = dt.date.fromisoformat(d["date"])
        if start <= day <= end:
            for s in d["sessions"]:
                out += convert(d["date"], s)
    return out


def window(args) -> tuple[dt.date, dt.date]:
    start = dt.date.fromisoformat(args.start) if args.start else dt.date.today()
    return start, start + dt.timedelta(days=7 * args.weeks - 1)


# ---------------------------------------------------------------- garmin
def client(interactive: bool = False):
    from garminconnect import Garmin

    load_dotenv(HERE / ".env")
    email, pw = os.getenv("GARMIN_EMAIL"), os.getenv("GARMIN_PASSWORD")
    if Path(TOKENS).exists() and not interactive:
        g = Garmin()
        g.login(TOKENS)
        return g
    if not email:
        email = input("Garmin email: ").strip()
    if not pw:
        pw = getpass.getpass("Garmin password (not shown): ")
    g = Garmin(email, pw, prompt_mfa=lambda: input("Garmin 2FA code: ").strip())
    g.login(TOKENS)
    return g


def cmd_login(args) -> None:
    g = client(interactive=True)
    print(f"Signed in as {g.get_full_name()}. Token saved in {TOKENS}, so you won't need the password again.")


def cmd_push(args) -> None:
    from .garmin_json import to_garmin

    start, end = window(args)
    todo = workouts_between(apply_adjustments(load_plan(args.plan), load_adjustments()), start, end)
    g = client()
    # Replace anything this tool loaded before for these dates.
    dates = {w.date[5:] for w in todo}
    existing, page = [], 0
    while True:
        batch = g.get_workouts(page * 100, 100)
        existing += batch
        if len(batch) < 100:
            break
        page += 1
    for old in existing:
        nm = old.get("workoutName", "")
        if nm.startswith("70.3 ") and nm[5:10] in dates:
            g.delete_workout(old["workoutId"])
    for w in todo:
        made = g.upload_workout(to_garmin(w, args.pool))
        g.schedule_workout(made["workoutId"], w.date)
        print(f"  {w.date}  {w.name}")
    print(f"Loaded {len(todo)} workouts. Open Garmin Connect on your phone to sync them to the watch.")


def cmd_fit(args) -> None:
    from .fitfile import write_fit

    start, end = window(args)
    out = Path(args.out).expanduser()
    todo = workouts_between(load_plan(args.plan), start, end)
    for w in todo:
        print(f"  {write_fit(w, out, args.pool).name}  {w.name}")
    print(f"Wrote {len(todo)} files to {out}. Copy them into GARMIN/NewFiles on the watch with OpenMTP.")


SPORTS = [("swim", "swim"), ("cycl", "bike"), ("bik", "bike"), ("ride", "bike"), ("run", "run"), ("strength", "strength")]


def sport_of(type_key: str) -> str:
    return next((v for k, v in SPORTS if k in type_key), "other")


def cmd_pull(args) -> None:
    end = dt.date.today()
    start = end - dt.timedelta(days=args.days - 1)
    g = client()
    acts = g.get_activities_by_date(start.isoformat(), end.isoformat())
    DATA.mkdir(exist_ok=True)
    days = {}
    for i in range(args.days):
        d = (start + dt.timedelta(days=i)).isoformat()
        rec = {"date": d, "activities": [a for a in acts if a.get("startTimeLocal", "").startswith(d)]}
        for key, fn in [("sleep", g.get_sleep_data), ("hrv", g.get_hrv_data), ("readiness", g.get_training_readiness)]:
            try:
                rec[key] = fn(d)
            except Exception as e:  # a missing day shouldn't stop the rest
                rec[key] = {"error": str(e)}
        (DATA / f"{d}.json").write_text(json.dumps(rec, indent=1))
        days[d] = rec
    report(load_plan(args.plan), days)
    print(f"\nRaw data saved in {DATA}")


def _get(obj, *path):
    for p in path:
        if isinstance(obj, list):
            obj = obj[0] if obj else None
        if not isinstance(obj, dict):
            return None
        obj = obj.get(p)
    return obj


def report(plan: dict, days: dict) -> None:
    planned = {d["date"]: d["sessions"] for d in plan["days"]}
    print(f"{'Date':<11} {'Planned':<28} {'Done on Garmin':<34} Sleep  HRV  Ready")
    hits = total = 0
    for d, rec in days.items():
        want = [s for s in planned.get(d, []) if s["sport"] != "other"]
        done = [f"{sport_of(_get(a, 'activityType', 'typeKey') or '')} {round((a.get('duration') or 0) / 60)}m" for a in rec["activities"]]
        done_sports = {x.split()[0] for x in done}
        for s in want:
            total += 1
            hits += s["sport"] in done_sports
        sleep = _get(rec.get("sleep"), "dailySleepDTO", "sleepScores", "overall", "value")
        hrv = _get(rec.get("hrv"), "hrvSummary", "lastNightAvg")
        ready = _get(rec.get("readiness"), "score")
        print(f"{d:<11} {', '.join(s['t'] for s in want)[:27]:<28} {', '.join(done)[:33]:<34} "
              f"{sleep or '-':<6} {hrv or '-':<4} {ready or '-'}")
    if total:
        print(f"\n{hits} of {total} planned sessions have a matching Garmin activity.")


SITE_URL = "https://cjuligwzksalxggugdew.supabase.co"
SITE_KEY = "sb_publishable_0e3ijtb2L7diJ0v0r_fRnw_r6H6iQ-5"  # publishable, same as the site's


def site_rows(plan: dict, acts: list[dict]) -> list[dict]:
    """Garmin activities -> website workout rows, matched to the plan by date and sport."""
    planned = {d["date"]: d["sessions"] for d in plan["days"]}
    used: set[tuple[str, str]] = set()
    rows = []
    for a in sorted(acts, key=lambda a: a.get("startTimeLocal", "")):
        date = a.get("startTimeLocal", "")[:10]
        sport = sport_of(_get(a, "activityType", "typeKey") or "")
        if sport == "other" or not date:
            continue
        sid = next((s["sid"] for s in planned.get(date, []) if s["sport"] == sport and (date, s["sid"]) not in used), None)
        if sid:
            used.add((date, sid))
        num = lambda k: round(a[k]) if a.get(k) is not None else None
        rows.append({
            "external_id": str(a["activityId"]), "date": date, "sport": sport, "planned_sid": sid,
            "distance_m": num("distance") or None, "duration_s": num("duration"),
            "avg_hr": num("averageHR"), "max_hr": num("maxHR"), "elevation_m": num("elevationGain"),
            "notes": a.get("activityName") or None,
        })
    return rows


def site_rpc(name: str, payload: dict):
    req = urllib.request.Request(
        f"{SITE_URL}/rest/v1/rpc/{name}",
        data=json.dumps(payload).encode(),
        headers={"apikey": SITE_KEY, "Authorization": f"Bearer {SITE_KEY}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Website said no: {e.code} {e.read().decode()[:300]}")


def cmd_sync(args) -> None:
    load_dotenv(HERE / ".env")
    key = os.getenv("SITE_IMPORT_KEY")
    if not key:
        raise SystemExit("Add SITE_IMPORT_KEY to tools/garmin/.env first (see README).")
    end = dt.date.today()
    start = end - dt.timedelta(days=args.days - 1)
    g = client()
    try:
        sync_workouts(g, key, start, end, args.plan)
    finally:
        try:  # metrics never stop workouts, or the nightly push that runs after this
            sync_metrics(g, key, start, end)
        except (Exception, SystemExit) as e:
            print(f"Couldn't send health metrics: {e}")


def sync_workouts(g, key: str, start: dt.date, end: dt.date, plan: str | None) -> None:
    acts = g.get_activities_by_date(start.isoformat(), end.isoformat())
    rows = site_rows(apply_adjustments(load_plan(plan), load_adjustments()), acts)
    if not rows:
        print("No Garmin activities in that window.")
        return
    n = site_rpc("import_workouts", {"p_key": key, "p_rows": rows})
    for x in rows:
        print(f"  {x['date']}  {x['sport']:<8} {round((x['duration_s'] or 0) / 60):>4} min  {'-> ' + x['planned_sid'] if x['planned_sid'] else '(extra)'}")
    print(f"Sent {n} activities to the website.")


def sync_metrics(g, key: str, start: dt.date, end: dt.date) -> None:
    from .metrics import catch_up_start, collect

    state = DATA / "metrics-state.json"
    data, errors = collect(g, catch_up_start(state, start, end), end)
    n = site_rpc("import_garmin_metrics", {"p_key": key, "p_data": data})
    print(f"Sent {n} rows of health metrics ({', '.join(f'{k} {len(v)}' for k, v in data.items())}).")
    for e in errors:
        print(f"  missed {e}")
    if not errors:
        DATA.mkdir(exist_ok=True)
        state.write_text(json.dumps({"complete_through": end.isoformat()}))


def cmd_read_fit(args) -> None:
    from garmin_fit_sdk import Decoder, Stream

    files = sorted(Path(args.folder).expanduser().glob("*.[fF][iI][tT]"))
    if not files:
        raise SystemExit("No .fit files there. On the watch they're in GARMIN/Activity.")
    for f in files[-args.last:]:
        msgs, errs = Decoder(Stream.from_file(str(f))).read()
        s = (msgs.get("session_mesgs") or [{}])[0]
        start = s.get("start_time")
        print(f"{start:%Y-%m-%d %H:%M}  " if start else f"{f.name}  ", end="")
        print(f"{str(s.get('sport', '?')):<10} {round((s.get('total_timer_time') or 0) / 60):>4} min  "
              f"{round((s.get('total_distance') or 0) / 1000, 2):>6} km  avg HR {s.get('avg_heart_rate') or '-'}")


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(prog="garmin703", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("login").set_defaults(fn=cmd_login)
    for name, fn in [("push", cmd_push), ("fit", cmd_fit)]:
        c = sub.add_parser(name)
        c.add_argument("--weeks", type=int, default=2)
        c.add_argument("--start", help="YYYY-MM-DD, default today")
        c.add_argument("--pool", type=int, default=25, help="pool length in metres")
        c.add_argument("--plan", help="plan.json path or URL")
        if name == "fit":
            c.add_argument("--out", default=str(HERE / "fit-out"))
        c.set_defaults(fn=fn)
    c = sub.add_parser("pull")
    c.add_argument("--days", type=int, default=7)
    c.add_argument("--plan")
    c.set_defaults(fn=cmd_pull)
    c = sub.add_parser("sync")
    c.add_argument("--days", type=int, default=7)
    c.add_argument("--plan")
    c.set_defaults(fn=cmd_sync)
    c = sub.add_parser("read-fit")
    c.add_argument("folder")
    c.add_argument("--last", type=int, default=20)
    c.set_defaults(fn=cmd_read_fit)
    args = p.parse_args(argv)
    try:
        args.fn(args)
    except KeyboardInterrupt:
        sys.exit(1)


if __name__ == "__main__":
    main()
