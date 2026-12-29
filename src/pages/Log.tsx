import { useState } from "react";
import { useStore } from "../lib/store";
import { fmt, today } from "../lib/dates";
import { day, type Sport } from "../lib/plan";
import { PageHead, SportIcon, btnPrimary } from "../components/ui";
import { figures, sourceWords } from "../components/SessionCard";
import { EXTRA, PEOPLE, type Person, type Workout } from "../lib/types";
import { SPORT } from "../lib/fun";
import type { LogTarget } from "../components/LogSheet";

const FEEL = ["", "Awful", "Meh", "Okay", "Good", "Great"];
/** The planned session a workout counts for: logged on the day, or moved from another day. */
export function plannedFor(w: Workout) {
  const at = w.for ?? (w.planned_sid && w.planned_sid !== EXTRA ? { date: w.date, sid: w.planned_sid } : null);
  const s = at ? day(at.date, w.person).ss.find((x) => x.sid === at.sid) : undefined;
  return s && at ? { s, date: at.date } : null;
}
export function Log({ onLog }: { onLog: (t: LogTarget) => void }) {
  const { data, me } = useStore();
  const [who, setWho] = useState<Person | "all">("all");
  const [sport, setSport] = useState<Sport | "all">("all");
  const list = data.workouts.filter((w) => (who === "all" || w.person === who) && (sport === "all" || w.sport === sport))
    .sort((a, b) => (b.date + (b.created_at ?? "")).localeCompare(a.date + (a.created_at ?? "")));
  const groups = new Map<string, typeof list>();
  list.forEach((w) => groups.set(w.date, [...(groups.get(w.date) ?? []), w]));
  const chip = (on: boolean) => `min-h-11 rounded-full px-4 text-[14px] font-medium ${on ? "bg-ink text-paper" : "text-ink2 hover:bg-sheet hover:text-ink"}`;
  return (
    <>
      <PageHead label={who === "all" ? "Both of you" : who === me ? "Your workouts" : `${who}'s workouts`} title="Training log">
        <button onClick={() => onLog({ date: today() })} className={`${btnPrimary} mt-5 !min-h-12`}>Log a workout</button>
      </PageHead>
      <div className="mt-5 flex flex-wrap justify-center gap-1" role="group" aria-label="Filter by person">
        <button className={chip(who === "all")} aria-pressed={who === "all"} onClick={() => setWho("all")}>Both</button>
        {PEOPLE.map((p) => <button key={p} className={chip(who === p)} aria-pressed={who === p} onClick={() => setWho(p)}>{p === me ? "Me" : p}</button>)}
      </div>
      <div className="mt-1 flex flex-wrap justify-center gap-1" role="group" aria-label="Filter by sport">
        <button className={chip(sport === "all")} aria-pressed={sport === "all"} onClick={() => setSport("all")}>All</button>
        {(["swim", "bike", "run", "strength"] as Sport[]).map((s) => <button key={s} className={chip(sport === s)} aria-pressed={sport === s} onClick={() => setSport(s)}>{SPORT[s].label}</button>)}
      </div>
      {list.length === 0 && <p className="mt-14 text-center text-[17px] text-ink2">Nothing here yet. The first one is the hardest.</p>}
      {[...groups].map(([d, ws]) => (
        <section key={d} className="hair mt-10 pt-5">
          <h2 className="label text-center !text-ink">{d === today() ? "Today" : fmt(d, { weekday: "long", day: "numeric", month: "long" })}</h2>
          <div className="mt-1">
            {ws.map((w) => {
              const pl = plannedFor(w), own = w.person === me;
              const extra = [w.feel ? `Felt ${FEEL[w.feel].toLowerCase()}` : "", sourceWords(w), pl && pl.date !== w.date ? `Counts for ${fmt(pl.date, { weekday: "long" })}` : ""].filter(Boolean).join(" · ");
              return (
                <button key={w.id} disabled={!own} onClick={() => onLog({ date: w.date, session: pl?.s, existing: w })}
                  className={`hair block w-full py-3.5 text-left first:border-t-0 ${own ? "hover:bg-sheet" : "cursor-default"}`}>
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 text-ink2"><SportIcon sport={w.sport} /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="cond text-[24px]">{pl?.s.t ?? `Extra ${SPORT[w.sport].label.toLowerCase()}`}</span><span className="text-[14px] font-semibold">{w.person === me ? "You" : w.person}</span></div>
                      <div className="text-[15px] tab">{figures(w, true)}</div>
                      {extra && <div className="text-[13px] text-ink2">{extra}</div>}
                      {w.notes && <p className="mt-1.5 max-w-[60ch] border-l-2 border-rule pl-3 text-[15px] text-ink2">{w.notes}</p>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
