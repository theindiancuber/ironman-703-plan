// Fun distance comparisons. A bigger "journeys" page comes in phase 3.
import type { Sport } from "./plan";
export const SPORT: Record<Sport, { label: string; color: string; verb: string }> = {
  swim: { label: "Swim", color: "var(--swim)", verb: "swam" },
  bike: { label: "Bike", color: "var(--bike)", verb: "rode" },
  run: { label: "Run", color: "var(--run)", verb: "ran" },
  strength: { label: "Strength", color: "var(--strength)", verb: "lifted" },
  other: { label: "Other", color: "var(--other)", verb: "did" },
};
const MARKS: Record<"swim" | "bike" | "run", [number, string][]> = {
  swim: [[1900, "the 70.3 swim"], [5000, "across Ghost Lake and back, twice"], [34000, "across the English Channel"], [100000, "Vancouver to Victoria by water"]],
  bike: [[90000, "the 70.3 bike course"], [128000, "Calgary to Banff"], [300000, "Calgary to Jasper"], [800000, "Toronto to New York"], [3400000, "Calgary to Toronto"]],
  run: [[21100, "a half marathon"], [42200, "a marathon"], [100000, "an ultra"], [180000, "Calgary to Lake Louise"], [800000, "Toronto to New York"]],
};
/** e.g. "34% of the way across the English Channel" */
export function nextMark(sport: Sport, metres: number) {
  if (sport !== "swim" && sport !== "bike" && sport !== "run") return null;
  const next = MARKS[sport].find(([m]) => m > metres) ?? MARKS[sport][MARKS[sport].length - 1];
  return { pct: Math.min(100, Math.round((metres / next[0]) * 100)), name: next[1], target: next[0] };
}
export const CHEERS = [
  "Banked. Future you on the Bow River says thanks.",
  "One more brick in the 70.3 wall.",
  "That's how finishers are made.",
  "Consistency beats intensity. Nailed it.",
  "Cochrane is getting closer.",
  "Logged and loved.",
  "Small wins, big finish line.",
];
export const cheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];
