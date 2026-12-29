import type { Adjustment, Level, Sport } from "./plan";
export const PEOPLE = ["Parth", "Stefano"] as const;
export type Person = (typeof PEOPLE)[number];
export type Status = "done" | "partial" | "skipped";
export type Workout = {
  id: string; person: Person; date: string; sport: Sport; planned_sid: string | null;
  status: Status; distance_m: number | null; duration_s: number | null;
  rpe: number | null; feel: number | null; notes: string | null;
  source: "manual" | "strava" | "health" | "garmin"; avg_hr?: number | null; created_at?: string;
  // Worked out in the browser (stats.ts prepare), never saved:
  for?: { date: string; sid: string }; // a workout done on another day that counts for this planned session
  garmin?: boolean; // a manual log joined with Garmin's copy of the same workout
};
/** planned_sid of a workout the person chose not to count for any planned session. */
export const EXTRA = "extra";
export type Checkin = { person: Person; date: string; sleep: number | null; energy: number | null; soreness: number | null; mood: number | null; note: string | null };
export type Settings = { person: Person; level: Level };
export type Data = { workouts: Workout[]; checkins: Checkin[]; settings: Settings[]; adjustments: Adjustment[] };
export type NewWorkout = Omit<Workout, "id" | "person" | "source"> & { id?: string };
export interface Backend {
  load(): Promise<Data>;
  saveWorkout(w: NewWorkout): Promise<void>;
  deleteWorkout(id: string): Promise<void>;
  saveCheckin(c: Omit<Checkin, "person">): Promise<void>;
  saveLevel(level: Level): Promise<void>;
  undoAdjustment(id: string): Promise<void>;
  subscribe(onChange: () => void): () => void;
}
