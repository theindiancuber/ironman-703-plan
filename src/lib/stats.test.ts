// The cases from the 2026-12-29 audit. All data here is made up.
import { beforeEach, describe, expect, it } from "vitest";
import { hms, isDate, setTodayForTests } from "./dates";
import { MILESTONES, nextMark } from "./fun";
import { setAdjustments } from "./plan";
import { fullWeeks, logFor, openMatch, prepare, sessionState, totals, mine, weekSummary, weekWords, weeksFinished } from "./stats";
import { day } from "./plan";
import { EXTRA, type Data, type Person, type Workout } from "./types";

let n = 0;
const w = (person: Person, date: string, planned_sid: string | null, more: Partial<Workout> = {}): Workout =>
  ({ id: `w${n++}`, person, date, sport: "swim", planned_sid, status: "done", distance_m: null, duration_s: null, rpe: null, feel: null, notes: null, source: "manual", ...more });
const data = (rows: Workout[]): Data => prepare({ workouts: rows, checkins: [], adjustments: [], settings: [{ person: "Parth", level: "lean" }, { person: "Stefano", level: "middle" }] });
const WEEK5 = ["swim", "bike", "swim", "run", "lift", "ride", "run"]; // Mon 11 Jan to Sun 17 Jan 2027
const SPORTS = ["swim", "bike", "swim", "run", "strength", "bike", "run"] as const;
const fullWeek = (p: Person, monday: string, skip: number[] = []) => WEEK5.flatMap((sid, i) => skip.includes(i) ? [] : [w(p, addDay(monday, i), sid, { sport: SPORTS[i] })]);
const addDay = (s: string, i: number) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); };

beforeEach(() => { setAdjustments([]); n = 0; });

describe("week count", () => {
  it("counts a Monday swim against the whole week", () => {
    setTodayForTests("2027-01-11");
    const d = data([w("Parth", "2027-01-11", "swim"), w("Stefano", "2027-01-11", "swim")]);
    const a = weekSummary(d, "Parth", "2027-01-11"), b = weekSummary(d, "Stefano", "2027-01-11");
    expect(weekWords(a)).toBe("1 of 6 sessions done");
    expect(weekWords(b)).toBe("1 of 7 sessions done");
    expect([a.lit, a.lights, a.pct]).toEqual([4, 24, 17]);
    expect([b.lit, b.lights, b.pct]).toEqual([4, 28, 14]);
  });
  it("shows 0 of 6 before anything is logged, and nothing is open on Monday", () => {
    setTodayForTests("2027-01-11");
    const a = weekSummary(data([]), "Parth", "2027-01-11");
    expect([a.done, a.total, a.pct, a.open]).toEqual([0, 6, 0, 0]);
  });
  it("counts holiday weeks, with the minimum version in full and nothing open", () => {
    setTodayForTests("2026-12-30");
    const d = data([w("Parth", "2026-12-28", "swim", { status: "partial" }), w("Stefano", "2026-12-28", "swim")]);
    const a = weekSummary(d, "Parth", "2026-12-28"), b = weekSummary(d, "Stefano", "2026-12-28");
    expect(weekWords(a)).toBe("1 of 6 sessions done");
    expect(weekWords(b)).toBe("1 of 7 sessions done");
    expect([a.lit, a.open, a.holiday]).toEqual([4, 0, true]);
  });
  it("gives part done half, so lights and percentage agree", () => {
    setTodayForTests("2027-01-13");
    const d = data([w("Parth", "2027-01-11", "swim"), w("Parth", "2027-01-12", "bike", { sport: "bike" }), w("Parth", "2027-01-13", "swim", { status: "partial" })]);
    const a = weekSummary(d, "Parth", "2027-01-11");
    expect([a.done, a.part, a.lit, a.lights, a.pct]).toEqual([2, 1, 10, 24, 42]);
    expect(weekWords(a)).toBe("2 of 6 sessions done, 1 part done");
  });
  it("calls a passed, unlogged session open this week and not done in a past week", () => {
    setTodayForTests("2027-01-12");
    const d = data([]);
    expect(weekSummary(d, "Parth", "2027-01-11").open).toBe(1);
    expect(sessionState(d, "Parth", "2027-01-11", day("2027-01-11").ss[0])).toBe("open");
    expect(sessionState(d, "Parth", "2027-01-12", day("2027-01-12").ss[0])).toBe("todo");
    expect(sessionState(d, "Parth", "2027-01-13", day("2027-01-13").ss[0])).toBe("upcoming");
    expect(sessionState(d, "Parth", "2027-01-05", day("2027-01-05").ss[0])).toBe("missed");
  });
  it("treats a skip like any unlogged session, with its own mark", () => {
    setTodayForTests("2027-01-12");
    const d = data([w("Parth", "2027-01-11", "swim", { status: "skipped" })]);
    expect(weekSummary(d, "Parth", "2027-01-11").done).toBe(0);
    expect(sessionState(d, "Parth", "2027-01-11", day("2027-01-11").ss[0])).toBe("skipped");
  });
});

describe("Lean and Middle", () => {
  it("counts 6 on Lean and 7 on Middle; the Thursday run is a bonus on Lean", () => {
    setTodayForTests("2027-01-18");
    const d = data([...fullWeek("Parth", "2027-01-11"), ...fullWeek("Stefano", "2027-01-11", [3])]);
    const a = weekSummary(d, "Parth", "2027-01-11"), b = weekSummary(d, "Stefano", "2027-01-11");
    expect([a.done, a.total, a.pct, a.bonus, a.full]).toEqual([6, 6, 100, true, true]);
    expect([b.done, b.total, b.pct, b.full]).toEqual([6, 7, 86, false]);
  });
  it("never lets the bonus run lower Lean, done or not, and marks it as a bonus before the day", () => {
    setTodayForTests("2027-01-12");
    const thu = day("2027-01-14").ss[0];
    expect(sessionState(data([]), "Parth", "2027-01-14", thu)).toBe("bonus");
    expect(sessionState(data([]), "Stefano", "2027-01-14", thu)).toBe("upcoming");
    setTodayForTests("2027-01-18");
    const a = weekSummary(data(fullWeek("Parth", "2027-01-11", [3])), "Parth", "2027-01-11");
    expect([a.done, a.total, a.bonus]).toEqual([6, 6, false]);
  });
  it("leaves athlete check-in out of race week, as the widget does", () => {
    setTodayForTests("2027-07-19");
    expect(weekSummary(data([]), "Parth", "2027-07-19").total).toBe(4);
    expect(weekSummary(data([]), "Stefano", "2027-07-19").total).toBe(4);
    expect(weekSummary(data([]), "Parth", "2027-07-12").total).toBe(5);
    expect(weekSummary(data([]), "Stefano", "2027-07-12").total).toBe(6);
  });
});

describe("moved and extra workouts", () => {
  it("counts Monday's swim done on Tuesday", () => {
    setTodayForTests("2027-01-12");
    const d = data([w("Parth", "2027-01-12", null, { distance_m: 700 })]);
    const a = weekSummary(d, "Parth", "2027-01-11");
    expect([a.done, a.open]).toEqual([1, 0]);
    expect(logFor(d, "Parth", "2027-01-11", "swim")?.date).toBe("2027-01-12");
    expect(sessionState(d, "Parth", "2027-01-11", day("2027-01-11").ss[0])).toBe("done");
  });
  it("does not count an extra the person marked as extra, or one of another sport", () => {
    setTodayForTests("2027-01-12");
    const d = data([w("Parth", "2027-01-12", EXTRA), w("Parth", "2027-01-12", null, { sport: "strength" })]);
    expect(weekSummary(d, "Parth", "2027-01-11").done).toBe(0);
    expect(totals(mine(d, "Parth")).swim.n).toBe(1);
  });
  it("does not let an early extra tick a session that is still in the future", () => {
    setTodayForTests("2027-01-11");
    const d = data([w("Parth", "2027-01-11", "swim"), w("Parth", "2027-01-11", null)]);
    expect(weekSummary(d, "Parth", "2027-01-11").done).toBe(1);
  });
  it("tells the log form where a new workout would count", () => {
    setTodayForTests("2027-01-13");
    const d = data([]);
    expect(openMatch(d, "Parth", "2027-01-13", "swim")?.date).toBe("2027-01-13");
    expect(openMatch(d, "Parth", "2027-01-13", "bike")?.date).toBe("2027-01-12");
    expect(openMatch(d, "Parth", "2027-01-13", "strength")).toBeNull();
  });
});

describe("Garmin and manual copies", () => {
  it("counts one workout once, with Garmin's numbers and the manual notes", () => {
    setTodayForTests("2027-01-12");
    const d = data([
      w("Parth", "2027-01-11", "swim", { distance_m: 800, duration_s: 2100, notes: "made-up note" }),
      w("Parth", "2027-01-11", null, { distance_m: 700, duration_s: 1500, source: "garmin" }),
    ]);
    const t = totals(mine(d, "Parth"));
    expect([t.swim.n, t.swim.m, t.swim.s]).toEqual([1, 700, 1500]);
    expect(d.workouts).toHaveLength(1);
    expect(d.workouts[0]).toMatchObject({ notes: "made-up note", garmin: true, planned_sid: "swim" });
  });
  it("keeps two different unplanned workouts on one day apart", () => {
    setTodayForTests("2027-01-12");
    const d = data([w("Parth", "2027-01-11", EXTRA, { sport: "run", duration_s: 1200 }), w("Parth", "2027-01-11", null, { sport: "run", duration_s: 3600, source: "garmin" })]);
    expect(totals(mine(d, "Parth")).run.n).toBe(2);
  });
});

describe("weeks in a row", () => {
  it("counts full weeks, lets part done count, and is never broken by a holiday week", () => {
    setTodayForTests("2027-01-18");
    const rows = [...fullWeek("Parth", "2026-12-14"), ...fullWeek("Parth", "2027-01-04"), ...fullWeek("Parth", "2027-01-11")];
    rows[rows.length - 1].status = "partial";
    const d = data(rows);
    expect(fullWeeks(d, ["Parth"])).toBe(3);
    expect(weeksFinished(d, ["Parth"])).toBe(3);
    expect(weeksFinished(d, ["Parth", "Stefano"])).toBe(0);
  });
  it("stops at a week with a session not done", () => {
    setTodayForTests("2027-01-18");
    expect(fullWeeks(data([...fullWeek("Parth", "2027-01-04", [0]), ...fullWeek("Parth", "2027-01-11")]), ["Parth"])).toBe(1);
  });
});

describe("dates and words", () => {
  it("rolls weeks at local midnight and across the year", () => {
    expect([day("2027-01-10").w, day("2027-01-11").w, day("2026-12-31").w, day("2027-01-01").w, day("2027-03-14").w, day("2027-03-15").w]).toEqual([4, 5, 3, 3, 13, 14]);
  });
  it("only accepts real dates", () => {
    expect([isDate("2027-01-20"), isDate("2027-02-30"), isDate("nope"), isDate(null)]).toEqual([true, false, false, false]);
  });
  it("never prints 60 minutes", () => {
    expect([hms(7170), hms(7199), hms(5400), hms(359)]).toEqual(["2h 00m", "2h 00m", "1h 30m", "6 min"]);
  });
  it("reads every milestone as a sentence", () => {
    for (const sport of ["swim", "bike", "run"] as const) {
      for (const [m] of MILESTONES[sport]) for (const f of [0.01, 0.5, 0.999]) {
        const text = nextMark(sport, m * f)!.text;
        expect(text).toMatch(/^\d+% of (the|a) /);
        expect(text).not.toMatch(/of (across|Calgary|Toronto|Vancouver)/);
        expect(text).not.toMatch(/^100%/);
      }
      expect(nextMark(sport, 9e9)!.text).toMatch(/^Past every milestone/);
    }
    expect(nextMark("swim", 3600)!.text).toBe("72% of the way across Ghost Lake and back, twice");
  });
});
