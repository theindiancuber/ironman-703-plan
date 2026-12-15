import { useState } from "react";
import { Plus } from "lucide-react";
import { useStore } from "../lib/store";
import { fmt, today } from "../lib/dates";
import { day, type Sport } from "../lib/plan";
import { Avatar, Card, SportBadge } from "../components/ui";
import { summary } from "../components/SessionCard";
import { PEOPLE, type Person } from "../lib/types";
import { SPORT } from "../lib/fun";
import type { LogTarget } from "../components/LogSheet";

const FEEL = ["", "😫", "😕", "😐", "🙂", "🤩"];
export function Log({ onLog }: { onLog: (t: LogTarget) => void }) {
  const { data, me } = useStore();
  const [who, setWho] = useState<Person | "all">("all");
  const [sport, setSport] = useState<Sport | "all">("all");
  const list = data.workouts
    .filter((w) => (who === "all" || w.person === who) && (sport === "all" || w.sport === sport))
    .sort((a, b) => (b.date + (b.created_at ?? "")).localeCompare(a.date + (a.created_at ?? "")));
  const groups = new Map<string, typeof list>();
  list.forEach((w) => groups.set(w.date, [...(groups.get(w.date) ?? []), w]));
  const chip = (on: boolean) => `min-h-10 rounded-full px-4 text-sm font-semibold transition ${on ? "bg-ink text-bg" : "bg-card text-mute border border-line"}`;
  return (
    <>
      <div className="mt-6 flex items-end justify-between gap-3 md:mt-10">
        <div><h1 className="font-display text-5xl font-extrabold uppercase leading-none">Training log</h1><p className="text-mute">Everything you've both done. Tap your own to edit.</p></div>
        <button onClick={() => onLog({ date: today() })} className="sun-grad flex min-h-12 shrink-0 items-center gap-2 rounded-2xl px-4 font-bold text-white"><Plus size={20} /><span className="hidden sm:inline">Add workout</span><span className="sm:hidden">Add</span></button>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className={chip(who === "all")} onClick={() => setWho("all")}>Both</button>
        {PEOPLE.map((p) => <button key={p} className={chip(who === p)} onClick={() => setWho(p)}>{p === me ? "Me" : p}</button>)}
        <span className="mx-1 w-px bg-line" />
        <button className={chip(sport === "all")} onClick={() => setSport("all")}>All sports</button>
        {(["swim", "bike", "run", "strength"] as Sport[]).map((s) => <button key={s} className={chip(sport === s)} onClick={() => setSport(s)}>{SPORT[s].label}</button>)}
      </div>
      {list.length === 0 && <Card className="mt-6 py-12 text-center"><div className="text-5xl">📒</div><h3 className="mt-3 font-display text-2xl font-bold uppercase">Nothing logged yet</h3><p className="text-mute">Your first workout will show up here. Go make history.</p></Card>}
      <div className="mt-4 space-y-6">
        {[...groups].map(([d, ws]) => (
          <section key={d}>
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-mute">{d === today() ? "Today" : fmt(d, { weekday: "long", month: "short", day: "numeric" })}</h2>
            <div className="grid gap-2 md:grid-cols-2">
              {ws.map((w) => {
                const planned = w.planned_sid ? day(w.date).ss.find((s) => s.sid === w.planned_sid) : null, own = w.person === me;
                return (
                  <button key={w.id} disabled={!own} onClick={() => onLog({ date: w.date, session: planned ?? undefined, existing: w })}
                    className={`rise flex items-start gap-3 rounded-2xl border border-line bg-card p-3 text-left ${own ? "hover:border-sun/50" : "cursor-default"}`}>
                    <div className="relative"><SportBadge sport={w.sport} size={44} /><span className="absolute -bottom-1 -right-1"><Avatar p={w.person} size={20} ring /></span></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2"><b className="truncate">{planned?.t ?? `${SPORT[w.sport].label} (extra)`}</b>{w.feel ? <span>{FEEL[w.feel]}</span> : null}{w.source === "strava" && <span className="rounded bg-[#FC4C02]/15 px-1.5 text-[10px] font-bold text-[#FC4C02]">STRAVA</span>}</div>
                      <div className="text-sm text-mute">{w.person === me ? "You" : w.person} · {summary(w)}{w.avg_hr ? ` · ♥ ${w.avg_hr}` : ""}</div>
                      {w.notes && <div className="mt-1 line-clamp-2 text-sm italic text-mute">“{w.notes}”</div>}
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${w.status === "done" ? "bg-ok/15 text-ok" : w.status === "partial" ? "bg-sun2/15 text-sun2" : "bg-card2 text-mute"}`}>{w.status === "done" ? "Done" : w.status === "partial" ? "Some" : "Skipped"}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
