import { useRef, useState } from "react";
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
  const saved = data.checkins.find((x) => x.person === me && x.date === date);
  // Answers show at once and are kept here, so a quick second tap can never send the first one back empty.
  const [local, setLocal] = useState<Partial<Record<K, number>>>({});
  const latest = useRef({ local, saved }); latest.current.saved = saved;
  const queue = useRef<Promise<void>>(Promise.resolve());
  const value = (k: K) => local[k] ?? saved?.[k] ?? null;
  const done = Q.every(({ k }) => value(k) != null);
  function set(k: K, v: number) {
    const next = { ...latest.current.local, [k]: v };
    latest.current.local = next; setLocal(next);
    queue.current = queue.current.then(async () => {
      const { local: l, saved: s } = latest.current;
      await backend.saveCheckin({ date, sleep: l.sleep ?? s?.sleep ?? null, energy: l.energy ?? s?.energy ?? null, soreness: l.soreness ?? s?.soreness ?? null, mood: l.mood ?? s?.mood ?? null, note: s?.note ?? null });
      await reload();
    }).catch((e) => { toast("Couldn't save the check-in.", "Check your connection and tap it again."); console.error(e); });
  }
  return (
    <div className="space-y-4">
      {Q.map(({ k, q, w }) => <div key={k}><Label className="mb-1.5">{q}</Label><Scale label={q} value={value(k)} onChange={(v) => set(k, v)} words={w} /></div>)}
      <p className="text-[13px] text-ink2" role="status">{done ? "Saved for today." : "Ten seconds. Once a day."}</p>
    </div>
  );
}
