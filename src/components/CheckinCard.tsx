import { useStore } from "../lib/store";
import { Card, toast } from "./ui";
import type { Checkin } from "../lib/types";

const Q: { k: keyof Pick<Checkin, "sleep" | "energy" | "soreness" | "mood">; q: string; e: string[] }[] = [
  { k: "sleep", q: "Sleep", e: ["😵", "🥱", "😐", "😌", "😴"] },
  { k: "energy", q: "Energy", e: ["🪫", "😮‍💨", "😐", "⚡", "🚀"] },
  { k: "soreness", q: "Soreness", e: ["🙂", "😐", "😬", "🤕", "🆘"] },
  { k: "mood", q: "Mood", e: ["😞", "😕", "😐", "😊", "🤩"] },
];
export function CheckinCard({ date }: { date: string }) {
  const { data, me, backend, reload } = useStore();
  const c = data.checkins.find((x) => x.person === me && x.date === date);
  const done = c && Q.every(({ k }) => c[k] != null);
  async function set(k: (typeof Q)[number]["k"], v: number) {
    const next = { date, sleep: c?.sleep ?? null, energy: c?.energy ?? null, soreness: c?.soreness ?? null, mood: c?.mood ?? null, note: c?.note ?? null, [k]: v };
    await backend.saveCheckin(next); await reload();
    if (Q.every(({ k: kk }) => next[kk] != null) && !done) toast("Check-in saved ✓", "The coach uses this to tune your week.");
  }
  return (
    <Card>
      <div className="flex items-baseline justify-between"><h3 className="font-display text-xl font-bold uppercase">How are you today?</h3><span className="text-xs text-mute">{done ? "✓ saved" : "10 seconds"}</span></div>
      <div className="mt-3 space-y-2.5">
        {Q.map(({ k, q, e }) => (
          <div key={k} className="flex items-center gap-2">
            <div className="w-20 shrink-0 text-sm font-semibold text-mute">{q}</div>
            <div className="flex flex-1 justify-between gap-1">
              {e.map((em, i) => (
                <button key={i} onClick={() => set(k, i + 1)} aria-label={`${q} ${i + 1} of 5`} aria-pressed={c?.[k] === i + 1}
                  className={`grid h-10 flex-1 place-items-center rounded-xl text-xl transition ${c?.[k] === i + 1 ? "scale-110 bg-card2 ring-2 ring-sun" : c?.[k] ? "opacity-35" : "bg-card2/40"}`}>{em}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
