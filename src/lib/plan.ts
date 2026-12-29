// The training plan: Mon Dec 14, 2026 to race day, Sun Jul 25, 2027.
// Ported from the original site. Logs reference sessions by date + sid.
import { P, diff, dur } from "./dates";

export type Sport = "swim" | "bike" | "run" | "strength" | "other";
export type Session = {
  sid: string; sport: Sport; t: string; h: string;
  min: number; distM?: number; items: [string, string][];
  minimum: string; mid?: boolean; race?: boolean;
  adj?: string; adjId?: string; // set when a personal adjustment changed or added this session
};
export type Day = { pre?: boolean; post?: boolean; w: number; dow: number; ph: string; flex: boolean; ss: Session[]; free: string };

export const START = "2026-12-14", RACE = "2027-07-25", WEEKS = 32;
export const TRACK_FROM = "2026-12-14"; // day 1: stats and "missed" start here
export const LIGHT = new Set([8, 12, 16, 20, 24, 28]);
export const PHASES = [
  { n: "Restart", a: 1, b: 3, f: "Short and easy. Weeks 2 and 3 are the holidays: the minimum version counts and nothing is a fail." },
  { n: "Base", a: 4, b: 14, f: "Slow, steady growth. Longer rides on the trainer, longer run/walks, swim further without stopping." },
  { n: "Build", a: 15, b: 24, f: "Outdoor rides on hills, brick runs, and the first work at 70.3 race effort." },
  { n: "Peak", a: 25, b: 29, f: "The biggest weeks. Race-effort long sessions, open water, a full rehearsal." },
  { n: "Taper", a: 30, b: 32, f: "Less training, more sleep. Arrive in Cochrane fresh." },
];
export const phase = (w: number) => PHASES.find((p) => w >= p.a && w <= p.b)!;
const SWIM = [500,500,500,600,700,800,900,700,1000,1100,1200,900,1300,1400,1500,1100,1600,1700,1800,1400,1900,2000,2100,1700,2200,2300,2400,1900,2400,2000,1600,1000];
const TUE = [30,30,30,40,40,45,45,35,50,50,55,40,60,60,60,45,60,65,65,50,70,70,75,50,75,75,75,60,70,60,45,30];
const RIDE = [45,45,45,60,65,70,80,60,90,95,100,75,110,120,120,90,135,140,150,105,160,165,180,120,180,195,210,150,210,150,90,0];
const BRICK = [0,0,0,5,10,10,10,0,10,15,15,10,15,20,20,10,20,20,25,15,25,30,30,15,30,30,30,20,30,20,15,0];
const LRUN = [20,20,20,25,30,30,35,25,40,45,45,35,50,55,60,45,65,70,75,55,80,85,90,65,95,100,105,80,100,75,50,0];
const THU = [20,20,20,20,25,25,25,20,30,30,30,25,30,35,35,25,35,35,40,30,40,40,45,30,45,45,45,35,40,35,25,0];
export const LEVELS = {
  lean: { n: "6 sessions a week", d: "The Thursday easy run is a bonus: it never counts against you." },
  middle: { n: "7 sessions a week", d: "The Thursday easy run counts as a planned session." },
} as const;
export type Level = keyof typeof LEVELS;

function ratio(w: number) { if (w <= 4) return "1 min jog, 1 min walk"; if (w <= 8) return "2 min jog, 1 min walk"; if (w <= 13) return "3 min jog, 1 min walk"; if (w <= 18) return "4 min jog, 1 min walk"; if (w <= 23) return "5 min run, 1 min walk"; if (w <= 27) return "7 min run, 1 min walk"; return "9 min run, 1 min walk (race rhythm)"; }
function swimRep(w: number) { if (w <= 2) return 25; if (w <= 5) return 50; if (w <= 9) return 100; if (w <= 13) return 200; if (w <= 17) return 300; if (w <= 21) return 400; if (w <= 24) return 500; if (w <= 27) return 800; return 1000; }
const fuel = (w: number) => (w <= 14 ? "30–60 g carbs an hour" : w <= 24 ? "60–80 g carbs an hour" : "80–90 g carbs an hour");
function swim(w: number, kind: "mon" | "wed"): [string, string][] {
  const t = SWIM[w - 1], rep = swimRep(w), early = w <= 3, warm = early ? 100 : 200, cool = early ? 50 : 100;
  const reps = (m: number, s: number) => { const n = Math.max(1, Math.floor(m / s)), l = m - n * s; return `${n} × ${s} m` + (l >= 50 ? ` + ${l} m easy` : ""); };
  if (w === 32) return [["Easy swim", `${t} m easy with 4 × 50 m at race effort`]];
  if (w === 29 && kind === "wed") return [["Warm-up", "200 m easy"], ["Race-distance swim", "2,000 m without stopping, steady. Not finished? Note how far you got. It still counts."]];
  if (kind === "mon") { const dr = early ? 150 : 200, main = t - warm - dr - cool; return [["Warm-up", `${warm} m easy, any stroke`], ["Drills", w <= 9 ? `${dr / 25} × 25 m: kick on your side blowing bubbles out, then catch-up freestyle. Rest 30 s.` : `${dr / 50} × 50 m: catch-up, fingertip drag, 6-kick switch. Rest 20 s.`], ["Main set", `${reps(main, Math.max(25, rep / 2))}, smooth and relaxed. Rest 20–30 s.`], ["Cool-down", `${cool} m easy`]]; }
  const main = t - warm - cool, eff = w >= 25 ? "race effort, sight every 6–8 strokes" : w >= 15 ? "steady, long-race effort" : "steady";
  return [["Warm-up", `${warm} m easy`], ["Main set", main <= rep ? `${main} m continuous, ${eff}` : `${reps(main, rep)}, ${eff}. Rest 30–45 s.`], ["Cool-down", `${cool} m easy`]];
}
function tue(w: number): { t: string; items: [string, string][] } {
  const m = TUE[w - 1], ph = phase(w).n;
  const blk = (t: string, set: string, eff: string, rest: string) => ({ t, items: [["Warm-up", "10 min easy, building"], [set, eff], ["Between reps", rest], ["Cool-down", "Easy until the time's up"]] as [string, string][] });
  if (ph === "Restart") return { t: "Easy spin + pickups", items: [["Easy spin", `${m} min, conversational`], ["Pickups", "4 × 30 s a bit harder, in the second half"]] };
  if (w === 32) return blk("Openers", "3 × 3 min", "Race effort, then spin easy", "3 min easy");
  if (LIGHT.has(w)) return blk("Steady ride", "3 × 5 min", "Steady, 6/10", "3 min easy");
  if (ph === "Base") { if (w % 2 === 0) return blk("4×4 intervals", w <= 6 ? "3 × 4 min hard" : "4 × 4 min hard", "8–9/10. Only a few words possible.", "3 min easy"); return blk("Sweet spot", w <= 9 ? "3 × 8 min" : "3 × 10 min", "7–8/10: hard but steady", "5 min easy"); }
  if (ph === "Build") return blk("Race effort", w <= 19 ? "3 × 12 min" : "3 × 15 min", "7/10: steady-hard. The effort you'll race at.", "5 min easy");
  if (ph === "Peak") return blk("Race effort", w <= 27 ? "2 × 25 min" : "2 × 20 min", "7/10. Eat and drink while you hold it.", "5 min easy");
  return blk("Taper ride", "3 × 8 min", "Race effort", "5 min easy");
}
const STRENGTH: [string, string][] = [["Goblet squat or leg press", "3 × 8–12. Legs: quads and glutes."], ["Romanian deadlift", "3 × 8–10, flat back. Hamstrings, glutes, lower back."], ["Dumbbell bench press or push-ups", "3 × 8–12. Chest and triceps."], ["Lat pulldown or assisted pull-up", "3 × 8–12. Back and biceps."], ["Dumbbell shoulder press", "3 × 8–12. Shoulders. Swimmers need them strong."], ["One-arm dumbbell row", "3 × 10 per arm. Upper back."], ["Split squat or step-up", "2 × 8 per leg. Balance and knees, for running."], ["Calf raises", "3 × 15, slow lowering. Achilles and shins, for running."], ["Plank, side plank or dead bug", "2 × 30–45 s each. Core, for holding position on the bike."]];
const STR_LIGHT = (w: number) => LIGHT.has(w) || w <= 3 || w >= 29;

const cache = new Map<string, Day>();
/** The shared plan for a date, or one person's version of it with their adjustments applied. */
export function day(date: string, person?: string): Day {
  let base = cache.get(date);
  if (!base) { base = build(date); cache.set(date, base); }
  const adj = person ? ADJ.get(`${person}|${date}`) : undefined;
  return adj ? applyAdjustments(base, adj) : base;
}

/** A personal change on top of the shared plan (table public.plan_adjustments). */
export type Adjustment = {
  id: string; person: string; date: string; sid: string; action: "change" | "skip" | "add";
  sport?: Sport | null; t?: string | null; h?: string | null; min?: number | null; dist_m?: number | null;
  items?: [string, string][] | null; minimum?: string | null; note?: string | null; made_by?: string;
};
let ADJ = new Map<string, Adjustment[]>();
export function setAdjustments(rows: Adjustment[]) {
  const m = new Map<string, Adjustment[]>();
  for (const a of rows) { const k = `${a.person}|${a.date}`; m.set(k, [...(m.get(k) ?? []), a]); }
  ADJ = m;
}
function applyAdjustments(d: Day, list: Adjustment[]): Day {
  let ss = d.ss.map((s) => ({ ...s }));
  for (const a of list) {
    const why = a.note || "Adjusted for you";
    if (a.action === "skip") { ss = ss.filter((s) => s.sid !== a.sid); continue; }
    const pick = <T,>(v: T | null | undefined, f: T) => (v === null || v === undefined ? f : v);
    if (a.action === "add") {
      ss.push({ sid: a.sid, sport: a.sport ?? "other", t: a.t ?? "Extra session", h: pick(a.h, a.min ? dur(a.min) : ""), min: a.min ?? 0,
        distM: a.dist_m ?? undefined, items: a.items ?? [], minimum: a.minimum ?? "", adj: why, adjId: a.id });
      continue;
    }
    ss = ss.map((s) => s.sid !== a.sid ? s : { ...s, sport: pick(a.sport, s.sport), t: pick(a.t, s.t), h: pick(a.h, a.min ? dur(a.min) : s.h),
      min: pick(a.min, s.min), distM: pick(a.dist_m, s.distM), items: pick(a.items, s.items), minimum: pick(a.minimum, s.minimum), adj: why, adjId: a.id });
  }
  return { ...d, ss };
}
function build(date: string): Day {
  const i = diff(START, date);
  const empty = { w: 0, dow: 0, ph: "", flex: false, ss: [], free: "" };
  if (i < 0) return { ...empty, pre: true };
  const w = Math.floor(i / 7) + 1, dow = (P(date).getDay() + 6) % 7;
  if (w > WEEKS) return { ...empty, post: true };
  const ph = phase(w).n, flex = w === 2 || w === 3, ss: Session[] = [];
  let free = "";
  const add = (s: Session) => ss.push(s);
  if (dow === 0) {
    add({ sid: "swim", sport: "swim", t: "Technique swim", h: `${SWIM[w - 1].toLocaleString()} m`, distM: SWIM[w - 1], min: Math.round(SWIM[w - 1] * 0.025 + 15), items: swim(w, "mon"), minimum: w <= 9 ? "Warm-up plus 200 m in any size of repeat." : "Warm-up plus 400 m." });
  } else if (dow === 1) {
    const b = tue(w); add({ sid: "bike", sport: "bike", t: b.t, h: `${TUE[w - 1]} min, trainer or outdoors`, min: TUE[w - 1], items: b.items, minimum: "10 min easy plus one harder rep." });
  } else if (dow === 2) {
    const d = w === 29 ? 2000 : SWIM[w - 1];
    add({ sid: "swim", sport: "swim", t: "Endurance swim", h: `${d.toLocaleString()} m`, distM: d, min: Math.round(SWIM[w - 1] * 0.025 + 15), items: swim(w, "wed"), minimum: w <= 9 ? "Warm-up plus 200 m." : "Warm-up plus 400 m." });
  } else if (dow === 3) {
    if (w < 32) add({ sid: "run", sport: "run", t: "Easy run", h: `${THU[w - 1]} min`, min: THU[w - 1], mid: true, items: [["Run/walk", `${THU[w - 1]} min: ${ratio(w)}. Conversational.`]], minimum: "10 min run/walk." });
    else free = "Travel day: fly to Calgary. Bike, wetsuit, helmet, shoes, race nutrition, race belt, tools.";
  } else if (dow === 4) {
    if (w === 32) add({ sid: "check", sport: "other", t: "Check-in + course", h: "Cochrane", min: 0, items: [["Athlete check-in", "Photo ID and race confirmation"], ["Build and test the bike", "20 min easy ride"], ["Drive the bike course", "At least the hills"], ["Carb-heavy dinner", "Familiar food, early night"]], minimum: "" });
    else if (w >= 31) free = "Rest day. Fresh legs for race week.";
    else add({ sid: "lift", sport: "strength", t: "Full-body strength", h: STR_LIGHT(w) ? "2 sets each, about 35 min" : "About 45 min", min: STR_LIGHT(w) ? 35 : 45, items: STRENGTH.map(([n, d]) => [n, STR_LIGHT(w) ? d.replace(/^\d ×/, "2 ×") : d] as [string, string]), minimum: "Squat, pulldown and push-ups, 2 sets each." });
  } else if (dow === 5) {
    if (w === 32) add({ sid: "ride", sport: "bike", t: "Shakeout", h: "Day before", min: 30, items: [["Easy spin", "20 min with 3 short pickups"], ["Easy swim", "10 min in the lake in your wetsuit, if allowed"], ["Rack your bike", "Tires, gears, bottles"]], minimum: "" });
    else {
      const r = RIDE[w - 1], br = BRICK[w - 1];
      const items: [string, string][] = [["Long ride", w === 29 ? `${r} min race rehearsal: after the first hour, 90 min at 70.3 race effort (7/10), on hills. Race kit, race breakfast, race nutrition.` : `${r} min, Zone 2, conversational.${w >= 15 ? " Outdoors on a hilly route when the weather allows: Calgary's bike course rolls." : ""}`]];
      if (w >= 21 && w <= 28 && !LIGHT.has(w)) items.push(["Race-effort finish", "Last 30 min at 70.3 race effort (7/10)"]);
      if (r >= 75) items.push(["Fuel on the bike", `${fuel(w)}, plus fluids and electrolytes. Practise what you'll race with.`]);
      if (br) items.push(["Brick run", `Straight off the bike: ${br} min, ${ratio(w)}`]);
      add({ sid: "ride", sport: "bike", t: br ? "Long ride + brick" : "Long ride", h: `${dur(r)}${br ? ` + ${br} min run` : ""}`, min: r + br, items, minimum: "30 min easy spin." });
    }
  } else {
    if (w === 32) add({ sid: "race", sport: "other", t: "IRONMAN 70.3 Calgary", h: "Cochrane, Sunday July 25", race: true, min: 0, items: [["Breakfast 3 hrs before", "Carbs you've practised with"], ["Swim 1.9 km, Ghost Lake", "Wetsuit. Warm up first, then steady and relaxed. Sight often."], ["Bike 90 km", "Rolling foothills at 7/10. Easier on the climbs than you want. 60–90 g carbs an hour."], ["Run 21.1 km", "Two hilly loops by the Bow River. Run 9, walk 1, walk the steep hills and aid stations. Keep eating."], ["Finish", "70.3 finishers. Both of you."]], minimum: "" });
    else if (w === 20) add({ sid: "run", sport: "run", t: "Toronto half or long run", h: "Sun May 2", min: LRUN[w - 1], items: [["If you're racing the Toronto half", "Rehearsal: start easy, run/walk, a gel every 30–40 min. Finish strong, not wrecked."], ["If not", `${LRUN[w - 1]} min long run: ${ratio(w)}`]], minimum: "15 min run/walk." });
    else {
      const lr = LRUN[w - 1], it: [string, string][] = [["Run/walk", `${lr} min: ${ratio(w)}${w >= 15 ? ". Include some hills: the Calgary run is hilly." : ""}`]];
      if (w >= 21 && w <= 28 && !LIGHT.has(w)) it.push(["Race-effort finish", "Last 15 min at steady 70.3 effort, keeping the walk breaks"]);
      if (lr >= 75) it.push(["Fuel", "A gel or chews every 30–40 min"]);
      add({ sid: "run", sport: "run", t: "Long run", h: dur(lr), min: lr, items: it, minimum: "15 min run/walk." });
    }
  }
  return { w, dow, ph, flex, ss, free };
}
// Is this session required for someone at this level?
// Check-in and other non-training items never count, here or in the widget.
export const required = (s: Session, lv: Level) => !s.race && s.sport !== "other" && (!s.mid || lv === "middle");

/** Planned minutes in a week: the height of that week's bar in the season profile. */
export function weekMinutes(w: number) {
  let m = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(START + "T00:00"); d.setDate(d.getDate() + (w - 1) * 7 + i);
    const s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    for (const x of day(s).ss) m += x.race ? 300 : x.min;
  }
  return m;
}
