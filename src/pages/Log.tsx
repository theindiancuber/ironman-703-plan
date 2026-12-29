import { useState } from "react";
import { useStore } from "../lib/store";
import { fmt, today } from "../lib/dates";
import { day, type Sport } from "../lib/plan";
import { Dot, Label, btnPrimary } from "../components/ui";
import { Metrics } from "../components/SessionCard";
import { PEOPLE, type Person } from "../lib/types";
import { SPORT } from "../lib/fun";
import type { LogTarget } from "../components/LogSheet";

const FEEL = ["", "Awful", "Meh", "Okay", "Good", "Great"];
export function Log({ onLog }: { onLog: (t: LogTarget) => void }) {
  const { data, me } = useStore();
  const [who, setWho] = useState<Person | "all">("all");
  const [sport, setSport] = useState<Sport | "all">("all");
  const list = data.workouts.filter((w) => (who === "all" || w.person === who) && (sport === "all" || w.sport === sport))
    .sort((a, b) => (b.date + (b.created_at ?? "")).localeCompare(a.date + (a.created_at ?? "")));
  const groups = new Map<string, typeof list>();
  list.forEach((w) => groups.set(w.date, [...(groups.get(w.date) ?? []), w]));
  const chip = (on: boolean) => `min-h-9 rounded-full border px-3.5 text-[11px] uppercase tracking-wider ${on ? "border-ink bg-ink text-paper" : "border-rule text-ink2 hover:border-ink"}`;
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 pt-6 md:pt-12">
        <div><Label>{list.length} entries</Label><h1 className="serif mt-2 text-[64px] md:text-[88px]">Training log.</h1></div>
        <button onClick={() => onLog({ date: today() })} className={btnPrimary}>Log a workout</button>
      </header>
      <div className="mt-6 flex flex-wrap gap-2">
        <button className={chip(who === "all")} onClick={() => setWho("all")}>Both</button>
        {PEOPLE.map((p) => <button key={p} className={chip(who === p)} onClick={() => setWho(p)}>{p === me ? "Me" : p}</button>)}
        <span className="mx-1 w-px self-stretch bg-rule" />
        <button className={chip(sport === "all")} onClick={() => setSport("all")}>All</button>
        {(["swim", "bike", "run", "strength"] as Sport[]).map((s) => <button key={s} className={chip(sport === s)} onClick={() => setSport(s)}>{SPORT[s].label}</button>)}
      </div>
      {list.length === 0 && <p className="serif mt-16 text-4xl text-ink3">Nothing here yet. The first one is the hardest.</p>}
      {[...groups].map(([d, ws]) => (
        <section key={d} className="startline mt-10 pt-3">
          <Label className="!text-ink">{d === today() ? "Today" : fmt(d, { weekday: "long", day: "numeric", month: "long" })}</Label>
          <div className="mt-2">
            {ws.map((w) => {
              const planned = w.planned_sid ? day(w.date, w.person).ss.find((s) => s.sid === w.planned_sid) : null, own = w.person === me;
              return (
                <button key={w.id} disabled={!own} onClick={() => onLog({ date: w.date, session: planned ?? undefined, existing: w })}
                  className={`hair block w-full py-4 text-left ${own ? "hover:bg-sheet" : "cursor-default"}`}>
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-2 font-medium"><Dot sport={w.sport} />{w.person === me ? "You" : w.person}</div>
                    <Metrics w={w} extra className="text-[15px]" />
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 pl-4">
                    <span className="font-serif text-[26px] leading-tight">{planned?.t ?? `Extra ${SPORT[w.sport].label.toLowerCase()}`}</span>
                    <span className="label !tracking-[.06em]">{[w.feel ? `Felt ${FEEL[w.feel].toLowerCase()}` : "", w.source === "strava" ? "From Strava" : w.source === "garmin" ? "From Garmin" : ""].filter(Boolean).join(" · ")}</span>
                  </div>
                  {w.notes && <p className="mt-1 max-w-[60ch] pl-4 font-serif text-[19px] italic leading-snug text-ink2">“{w.notes}”</p>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
