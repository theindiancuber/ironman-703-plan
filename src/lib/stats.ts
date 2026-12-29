import { addDays, today } from "./dates";
import { day, required, START, TRACK_FROM, RACE, type Level, type Session, type Sport } from "./plan";
import type { Data, Person, Workout } from "./types";

export const levelOf = (d: Data, p: Person): Level => d.settings.find((s) => s.person === p)?.level ?? "lean";
export const logFor = (d: Data, p: Person, date: string, sid: string) =>
  d.workouts.find((w) => w.person === p && w.date === date && w.planned_sid === sid);

export type SessState = "done" | "partial" | "skipped" | "missed" | "todo" | "optional" | "upcoming";
export function sessionState(d: Data, p: Person, date: string, s: Session): SessState {
  const w = logFor(d, p, date, s.sid);
  if (w) return w.status;
  const req = required(s, levelOf(d, p)) && !day(date, p).flex;
  const t = today();
  if (date < t) return req && date >= TRACK_FROM ? "missed" : "optional";
  if (date > t) return "upcoming";
  return req ? "todo" : "optional";
}

/** Planned vs completed required sessions between two dates (inclusive, up to today). */
export function completion(d: Data, p: Person, from: string, to: string) {
  const lv = levelOf(d, p), t = today();
  let plan = 0, done = 0;
  for (let x = from < TRACK_FROM ? TRACK_FROM : from; x <= to && x <= t; x = addDays(x, 1)) {
    const dd = day(x, p); if (dd.pre || dd.post) continue;
    for (const s of dd.ss) {
      if (s.race) continue;
      const w = logFor(d, p, x, s.sid), ok = w && w.status !== "skipped";
      const req = required(s, lv) && !dd.flex;
      // today's sessions only count once logged, so the % doesn't drop in the morning
      if (req && (x < t || ok)) plan++;
      if (ok && req) done++;
    }
  }
  return { plan, done, pct: plan ? Math.round((done / plan) * 100) : null };
}

/** Days in a row where every required session was done (rest days carry the streak). */
export function streak(d: Data, p: Person) {
  const lv = levelOf(d, p), t = today();
  let n = 0;
  for (let x = t; x >= TRACK_FROM && x >= START; x = addDays(x, -1)) {
    const dd = day(x, p), req = dd.ss.filter((s) => required(s, lv) && !dd.flex);
    const any = dd.ss.some((s) => { const w = logFor(d, p, x, s.sid); return w && w.status !== "skipped"; });
    const all = req.every((s) => { const w = logFor(d, p, x, s.sid); return w && w.status !== "skipped"; });
    if (x === t && !any) continue; // today isn't over yet
    if (!req.length && !any) continue; // rest day: carries the streak
    if (all || (dd.flex && any)) n++; else break;
  }
  return n;
}

export type Totals = Record<Sport, { m: number; s: number; n: number }>;
export function totals(ws: Workout[]): Totals {
  const z = () => ({ m: 0, s: 0, n: 0 });
  const t: Totals = { swim: z(), bike: z(), run: z(), strength: z(), other: z() };
  for (const w of ws) {
    if (w.status === "skipped" || w.date < TRACK_FROM) continue;
    const x = t[w.sport]; x.n++; x.m += Number(w.distance_m ?? 0); x.s += w.duration_s ?? 0;
  }
  return t;
}
export const mine = (d: Data, p: Person) => d.workouts.filter((w) => w.person === p);
export const daysToRace = () => Math.max(0, Math.round((new Date(RACE).getTime() - new Date(today()).getTime()) / 864e5));
export const km = (m: number, dp = 1) => (m / 1000).toLocaleString(undefined, { maximumFractionDigits: dp });
