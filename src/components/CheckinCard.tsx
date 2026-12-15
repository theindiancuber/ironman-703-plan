import { useStore } from "../lib/store";
import { Label, Scale, toast } from "./ui";
import type { Checkin } from "../lib/types";

type K = keyof Pick<Checkin, "sleep" | "energy" | "soreness" | "mood">;
const Q: { k: K; q: string; w: string[] }[] = [
  { k: "sleep", q: "Sleep", w: ["Awful", "Poor", "Okay", "Good", "Great"] },
  { k: "energy", q: "Energy", w: ["Empty", "Low", "Okay", "Good", "Flying"] },
  { k: "soreness", q: "Soreness", w: ["None", "Light", "Some", "Sore", "Hurt"] },
  { k: "mood", q: "Mood", w: ["Low", "Meh", "Okay", "Good", "Great"] },
];
export function CheckinCard({ date }: { date: string }) {
  const { data, me, backend, reload } = useStore();
  const c = data.checkins.find((x) => x.person === me && x.date === date);
  const done = !!c && Q.every(({ k }) => c[k] != null);
  async function set(k: K, v: number) {
    const next = { date, sleep: c?.sleep ?? null, energy: c?.energy ?? null, soreness: c?.soreness ?? null, mood: c?.mood ?? null, note: c?.note ?? null, [k]: v };
    await backend.saveCheckin(next); await reload();
    if (!done && Q.every(({ k: kk }) => next[kk] != null)) toast("Check-in saved.", "The coach uses this to tune your week");
  }
  return (
    <div className="space-y-4">
      {Q.map(({ k, q, w }) => <div key={k}><Label className="mb-1.5">{q}</Label><Scale label={q} value={c?.[k]} onChange={(v) => set(k, v)} words={w} /></div>)}
      <p className="font-mono text-[11px] uppercase tracking-wider text-ink3">{done ? "Saved for today" : "Ten seconds. Once a day."}</p>
    </div>
  );
}
