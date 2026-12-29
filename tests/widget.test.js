// The Home Screen widget has its own copy of the week rules (it cannot import the site's code).
// This runs both on the same made-up weeks and fails if they disagree.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addDays, setTodayForTests } from "../src/lib/dates";
import { START, WEEKS, day, setAdjustments } from "../src/lib/plan";
import { prepare, weekSummary } from "../src/lib/stats";

class Color { static dynamic() { return new Color(); } static white() { return new Color(); } }
const mod = { exports: {} };
new Function("module", "Color", readFileSync(new URL("../public/widget.js", import.meta.url), "utf8"))(mod, Color);
const model = mod.exports.model;

// plan.json, built the way vite.config.ts builds it
const days = [];
for (let i = 0; i < WEEKS * 7; i++) { const date = addDays(START, i), d = day(date); if (d.ss.length) days.push({ date, week: d.w, phase: d.ph, holiday: d.flex, sessions: d.ss }); }
const plan = { version: 1, start: START, weeks: WEEKS, days };

let n = 0;
const w = (date, sid, sport, more = {}) => ({ id: `w${n++}`, person: "Parth", date, sport, planned_sid: sid, status: "done", distance_m: null, duration_s: null, rpe: null, feel: null, notes: null, source: "manual", ...more });
const CASES = {
  "nothing logged, Monday": ["2027-01-11", []],
  "Monday swim": ["2027-01-11", [w("2027-01-11", "swim", "swim")]],
  "holiday week, one part done": ["2026-12-30", [w("2026-12-28", "swim", "swim", { status: "partial" })]],
  "two done and one part done": ["2027-01-13", [w("2027-01-11", "swim", "swim"), w("2027-01-12", "bike", "bike"), w("2027-01-13", "swim", "swim", { status: "partial" })]],
  "a skip": ["2027-01-12", [w("2027-01-11", "swim", "swim", { status: "skipped" })]],
  "Monday's swim done on Tuesday": ["2027-01-12", [w("2027-01-12", null, "swim")]],
  "an extra marked as extra": ["2027-01-12", [w("2027-01-12", "extra", "swim")]],
  "manual plus Garmin copy": ["2027-01-13", [w("2027-01-11", "swim", "swim"), w("2027-01-11", null, "swim", { source: "garmin" })]],
  "bonus run done": ["2027-01-14", [w("2027-01-14", "run", "run")]],
  "race week": ["2027-07-20", [w("2027-07-19", "swim", "swim")]],
};
describe("widget and site agree", () => {
  for (const level of ["lean", "middle"]) for (const [name, [today, rows]] of Object.entries(CASES)) {
    it(`${name} (${level})`, () => {
      setTodayForTests(today); setAdjustments([]);
      const data = prepare({ workouts: rows, checkins: [], adjustments: [], settings: [{ person: "Parth", level }] });
      const mon = addDays(today, -((new Date(today + "T12:00").getDay() + 6) % 7));
      const site = weekSummary(data, "Parth", mon);
      const m = model(plan, { level, logs: rows.map((r) => ({ date: r.date, sid: r.planned_sid, sport: r.sport, status: r.status, source: r.source })), adjustments: [] }, today);
      expect({ total: m.plan_n, done: m.done_n, part: m.part_n }).toEqual({ total: site.total, done: site.done, part: site.part });
    });
  }
});
