// Demo mode (?demo): fake data kept in this browser only. No login, no network.
import type { Backend, Checkin, Data, Person, Workout } from "./types";
import { addDays, today } from "./dates";
import { day, TRACK_FROM } from "./plan";

const KEY = "demo-data-v2";
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
function seed(): Data {
  const r = rng(703), t = today(), workouts: Workout[] = [], checkins: Checkin[] = [];
  const NOTES = ["Felt strong today.", "Breathing still hard after 50 m.", "Legs heavy from work.", "Great session!", "Windy, cut it short.", "Knee a bit sore on the downhill.", null, null, null];
  for (let d = TRACK_FROM; d < t; d = addDays(d, 1)) {
    for (const p of ["Parth", "Stefano"] as Person[]) {
      const skill = p === "Stefano" ? 1.15 : 0.85, keen = p === "Stefano" ? 0.88 : 0.78;
      for (const s of day(d).ss) {
        if (s.mid && p === "Parth" && r() < 0.6) continue;
        const roll = r();
        const status = roll < keen ? "done" : roll < keen + 0.1 ? "partial" : "skipped";
        const f = (status === "partial" ? 0.6 : 1) * skill * (0.85 + r() * 0.3);
        const mins = s.min * (status === "partial" ? 0.6 : 0.95 + r() * 0.15);
        const dist = s.sport === "swim" ? (s.distM ?? 500) * f : s.sport === "bike" ? (mins / 60) * 24000 * skill : s.sport === "run" ? (mins / 60) * 8500 * skill : null;
        workouts.push({ id: crypto.randomUUID(), person: p, date: d, sport: s.sport, planned_sid: s.sid, status, distance_m: status === "skipped" || dist == null ? null : Math.round(dist / 10) * 10, duration_s: status === "skipped" ? null : Math.round(mins) * 60, rpe: status === "skipped" ? null : 4 + Math.floor(r() * 4), feel: 2 + Math.floor(r() * 4), notes: NOTES[Math.floor(r() * NOTES.length)], source: p === "Stefano" && s.sport !== "swim" && s.sport !== "strength" ? "strava" : "manual", avg_hr: p === "Stefano" && s.sport !== "strength" ? 128 + Math.floor(r() * 25) : null, created_at: d });
      }
      checkins.push({ person: p, date: d, sleep: 2 + Math.floor(r() * 4), energy: 2 + Math.floor(r() * 4), soreness: 1 + Math.floor(r() * 3), mood: 3 + Math.floor(r() * 3), note: null });
    }
  }
  // Stefano already did today's session
  const s0 = day(t).ss[0];
  if (s0) workouts.push({ id: crypto.randomUUID(), person: "Stefano", date: t, sport: s0.sport, planned_sid: s0.sid, status: "done", distance_m: s0.distM ? Math.round(s0.distM * 1.2) : s0.sport === "bike" ? 14200 : null, duration_s: s0.min * 60, rpe: 6, feel: 5, notes: "Extra laps, felt amazing.", source: "manual", created_at: t + "T07" });
  return { workouts, checkins, settings: [{ person: "Parth", level: "lean" }, { person: "Stefano", level: "middle" }], adjustments: [] };
}
export function demoBackend(me: Person): Backend {
  let subs: (() => void)[] = [];
  let mem: Data | null = null; // used when the browser blocks storage
  const read = (): Data => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch { /* ignore */ } if (mem) return mem; const d = seed(); write(d); return d; };
  const write = (d: Data) => { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ } };
  const change = (f: (d: Data) => void) => { const d = read(); f(d); write(d); subs.forEach((s) => s()); };
  return {
    async load() { const d = read(); return { ...d, adjustments: d.adjustments ?? [] }; },
    async undoAdjustment(id) { change((d) => { d.adjustments = (d.adjustments ?? []).filter((a) => a.id !== id); }); },
    async saveWorkout(x) { change((d) => { const w = { source: "manual" as const, created_at: new Date().toISOString(), ...x, id: x.id ?? crypto.randomUUID(), person: me }; d.workouts = [...d.workouts.filter((o) => o.id !== w.id), w as Workout]; }); },
    async deleteWorkout(id) { change((d) => { d.workouts = d.workouts.filter((w) => w.id !== id); }); },
    async saveCheckin(c) { change((d) => { d.checkins = [...d.checkins.filter((o) => !(o.person === me && o.date === c.date)), { ...c, person: me }]; }); },
    async saveLevel(level) { change((d) => { d.settings = [...d.settings.filter((s) => s.person !== me), { person: me, level }]; }); },
    subscribe(f) { subs.push(f); return () => { subs = subs.filter((s) => s !== f); }; },
  };
}
export const resetDemo = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
