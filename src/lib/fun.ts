// Sport names and distance milestones.
import type { Sport } from "./plan";
export const SPORT: Record<Sport, { label: string; verb: string }> = {
  swim: { label: "Swim", verb: "Swam" },
  bike: { label: "Bike", verb: "Rode" },
  run: { label: "Run", verb: "Ran" },
  strength: { label: "Strength", verb: "Lifted" },
  other: { label: "Other", verb: "Did" },
};
// Each milestone is the end of a full sentence: "72% of …". Written out whole so every one reads properly.
const MARKS: Record<"swim" | "bike" | "run", [number, string][]> = {
  swim: [[1900, "the 70.3 swim"], [5000, "the way across Ghost Lake and back, twice"], [34000, "the way across the English Channel"], [100000, "the way from Vancouver to Victoria by water"]],
  bike: [[90000, "the 70.3 bike course"], [128000, "the way from Calgary to Banff"], [410000, "the way from Calgary to Jasper"], [800000, "the way from Toronto to New York"], [3400000, "the way from Calgary to Toronto"]],
  run: [[21100, "a half marathon"], [42200, "a marathon"], [100000, "a 100 km ultra"], [180000, "the way from Calgary to Lake Louise"], [800000, "the way from Toronto to New York"]],
};
/** The next distance milestone, e.g. { pct: 72, text: "72% of the way across Ghost Lake and back, twice" }. */
export function nextMark(sport: Sport, metres: number) {
  if (sport !== "swim" && sport !== "bike" && sport !== "run") return null;
  const list = MARKS[sport], next = list.find(([m]) => m > metres);
  if (!next) return { pct: 100, text: `Past every milestone: ${list[list.length - 1][1].replace(/^the way /, "")}, done` };
  const pct = Math.floor((metres / next[0]) * 100);
  return { pct, text: `${pct}% of ${next[1]}` };
}
export const MILESTONES = MARKS;
