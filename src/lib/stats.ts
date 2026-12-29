// Every count, percentage and state on the site comes from this file.
// The Home Screen widget (public/widget.js) repeats the week rules; stats.test.ts checks they agree.
import { addDays, mondayOf, today } from "./dates";
import { day, required, START, RACE, WEEKS, type Level, type Session, type Sport } from "./plan";
import { EXTRA, PEOPLE, type Data, type Person, type Workout } from "./types";

export const LIGHTS = 4; // lights per required session on the band: done lights 4, part done 2
export const levelOf = (d: Data, p: Person): Level => d.settings.find((s) => s.person === p)?.level ?? "lean";
const counts = (w?: Workout) => !!w && w.status !== "skipped";

/** One entry per real workout: joins Garmin's copy of a session to the manual log of the same session. */
export function dedupe(ws: Workout[]): Workout[] {
  const copies = ws.filter((w) => w.source === "garmin" && !w.planned_sid && w.status !== "skipped");
  const near = (a?: number | null, b?: number | null) => !a || !b || (a / b > 0.6 && a / b < 1.67);
  const used = new Set<string>(), joined = new Map<string, Workout>();
  for (const m of ws) {
    if (m.source === "garmin" || m.status === "skipped") continue;
    // The import drops Garmin's plan link only when a manual log already holds it, so a linked manual log
    // on the same day and sport is the same workout. An unlinked one must also be about the same size.
    const linked = !!m.planned_sid && m.planned_sid !== EXTRA;
    const g = copies.find((c) => !used.has(c.id) && c.person === m.person && c.date === m.date && c.sport === m.sport
      && (linked || (near(c.duration_s, m.duration_s) && near(Number(c.distance_m), Number(m.distance_m)))));
    if (!g) continue;
    used.add(g.id);
    joined.set(m.id, { ...m, distance_m: g.distance_m ?? m.distance_m, duration_s: g.duration_s ?? m.duration_s, avg_hr: g.avg_hr ?? m.avg_hr, garmin: true });
  }
  return ws.filter((w) => !used.has(w.id)).map((w) => joined.get(w.id) ?? w);
}

/** A workout with no plan link counts for an open session of the same sport in the same week. */
function linkMoved(d: Data, ws: Workout[]): Workout[] {
  const t = today(), out = ws.map((w) => ({ ...w, for: undefined as Workout["for"] }));
  for (const p of PEOPLE) {
    const lv = levelOf(d, p), mine = out.filter((w) => w.person === p);
    const direct = (date: string, sid: string) => mine.some((w) => w.date === date && w.planned_sid === sid && w.status !== "skipped");
    const free = mine.filter((w) => w.status !== "skipped" && w.planned_sid !== EXTRA && w.date >= START
      && !(w.planned_sid && day(w.date, p).ss.some((s) => s.sid === w.planned_sid))).sort((a, b) => a.date.localeCompare(b.date));
    const taken = new Set<string>();
    for (const w of free) {
      const m = mondayOf(w.date);
      for (let i = 0; i < 7; i++) {
        const x = addDays(m, i);
        if (x > t) break;
        const s = day(x, p).ss.find((o) => o.sport === w.sport && required(o, lv) && !direct(x, o.sid) && !taken.has(`${x}|${o.sid}`));
        if (s) { taken.add(`${x}|${s.sid}`); w.for = { date: x, sid: s.sid }; break; }
      }
    }
  }
  return out;
}
/** Run once on loaded data (after plan adjustments are set): removes double entries and credits moved sessions. */
export const prepare = (d: Data): Data => ({ ...d, workouts: linkMoved(d, dedupe(d.workouts)) });

/** The log that counts for a planned session: one made on the day, or one moved from another day. */
export function logFor(d: Data, p: Person, date: string, sid: string) {
  const direct = d.workouts.find((w) => w.person === p && !w.for && w.date === date && w.planned_sid === sid);
  if (direct && direct.status !== "skipped") return direct;
  return d.workouts.find((w) => w.person === p && w.for?.date === date && w.for.sid === sid) ?? direct;
}

export type SessState = "done" | "partial" | "skipped" | "todo" | "open" | "missed" | "bonus" | "upcoming" | "none";
/** The one list of session states. Rows, keys and screen reader text all come from here. */
export const STATES: Record<SessState, { mark: string; label: string }> = {
  done: { mark: "✓", label: "Done" },
  partial: { mark: "◐", label: "Part done" },
  todo: { mark: "●", label: "Today" },
  open: { mark: "○", label: "Still open" },
  skipped: { mark: "–", label: "Skipped" },
  missed: { mark: "×", label: "Not done" },
  bonus: { mark: "+", label: "Bonus" },
  upcoming: { mark: "·", label: "Later" },
  none: { mark: "", label: "" },
};
export function sessionState(d: Data, p: Person, date: string, s: Session): SessState {
  const w = logFor(d, p, date, s.sid);
  if (w) return w.status;
  if (s.race || s.sport === "other") return "none";
  if (!required(s, levelOf(d, p))) return "bonus";
  const t = today();
  if (date > t) return "upcoming";
  if (date === t) return "todo";
  return mondayOf(date) === mondayOf(t) ? "open" : "missed";
}

export type WeekSum = {
  total: number; done: number; part: number; // required sessions; fully done; part done
  lights: number; lit: number; pct: number; // the band: pct is lit ÷ lights, the only percentage rule
  open: number; // required sessions whose day has passed with nothing logged (never in a holiday week)
  bonus: boolean; holiday: boolean; full: boolean; // full: every required session done or part done
};
/** One person's week. Total is every required session in the week, whatever day it is today. */
export function weekSummary(d: Data, p: Person, monday: string): WeekSum {
  const lv = levelOf(d, p), t = today();
  let total = 0, done = 0, part = 0, lit = 0, open = 0, bonus = false, holiday = false;
  for (let i = 0; i < 7; i++) {
    const x = addDays(monday, i), dd = day(x, p);
    holiday ||= dd.flex;
    for (const s of dd.ss) {
      const w = logFor(d, p, x, s.sid);
      if (!required(s, lv)) { if (s.mid && counts(w)) bonus = true; continue; }
      total++;
      // In a holiday week the minimum version counts in full.
      const credit = !counts(w) ? 0 : w!.status === "done" || dd.flex ? 1 : 0.5;
      if (credit === 1) done++; else if (credit) part++; else if (x < t && !dd.flex) open++;
      lit += credit * LIGHTS;
    }
  }
  const lights = total * LIGHTS;
  return { total, done, part, lights, lit, pct: lights ? Math.round((lit / lights) * 100) : 0, open, bonus, holiday, full: total > 0 && done + part === total };
}
/** "2 of 6 sessions done", with part-done sessions named when there are any. */
export const weekWords = (w: WeekSum) => `${w.done} of ${w.total} sessions done${w.part ? `, ${w.part} part done` : ""}`;

const weekNo = (date: string) => day(date).w;
/** Full weeks in a row, up to now. A holiday week never breaks the run. This week counts once it is full. */
export function fullWeeks(d: Data, people: Person[]) {
  const full = (m: string) => people.every((p) => weekSummary(d, p, m).full);
  let m = mondayOf(today()), n = 0;
  if (m > RACE) m = mondayOf(RACE);
  if (weekNo(m) && full(m)) n++;
  for (m = addDays(m, -7); m >= START; m = addDays(m, -7)) {
    if (full(m)) n++; else if (!day(m).flex) break;
  }
  return n;
}
/** Weeks so far in which everyone listed finished every required session. */
export function weeksFinished(d: Data, people: Person[]) {
  let n = 0;
  for (let i = 0, m = START; i < WEEKS && m <= today(); i++, m = addDays(m, 7)) if (people.every((p) => weekSummary(d, p, m).full)) n++;
  return n;
}

/** Where a new, unplanned workout would count: the same day's session first, then the earliest open one this week. */
export function openMatch(d: Data, p: Person, date: string, sport: Sport): { date: string; s: Session } | null {
  const lv = levelOf(d, p), t = today(), m = mondayOf(date);
  const free = (x: string) => day(x, p).ss.find((s) => s.sport === sport && required(s, lv) && !counts(logFor(d, p, x, s.sid)));
  const same = free(date);
  if (same) return { date, s: same };
  for (let i = 0; i < 7; i++) { const x = addDays(m, i); if (x > t) break; const s = free(x); if (s) return { date: x, s }; }
  return null;
}

export type Totals = Record<Sport, { m: number; s: number; n: number }>;
export function totals(ws: Workout[]): Totals {
  const z = () => ({ m: 0, s: 0, n: 0 });
  const t: Totals = { swim: z(), bike: z(), run: z(), strength: z(), other: z() };
  for (const w of ws) {
    if (w.status === "skipped" || w.date < START) continue;
    const x = t[w.sport]; x.n++; x.m += Number(w.distance_m ?? 0); x.s += w.duration_s ?? 0;
  }
  return t;
}
export const mine = (d: Data, p: Person) => d.workouts.filter((w) => w.person === p);
/** The day of the newest workout that came from Garmin, or null. */
export const lastGarmin = (d: Data, p: Person) => mine(d, p).filter((w) => w.source === "garmin" || w.garmin).map((w) => w.date).sort().pop() ?? null;
export const daysToRace = () => Math.max(0, Math.round((new Date(RACE).getTime() - new Date(today()).getTime()) / 864e5));
export const km = (m: number, dp = 1) => (m / 1000).toLocaleString(undefined, { maximumFractionDigits: dp });
/** Distances the same way everywhere: swims in metres, rides and runs in km. */
export const dist = (sport: Sport, m: number) => (sport === "swim" ? `${Math.round(m).toLocaleString()} m` : `${km(m)} km`);
