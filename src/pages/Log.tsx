import { useState } from "react";
import { Plus } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, today } from "../lib/dates";
import { day } from "../lib/plan";
import { PageHead, SportIcon, btnQuiet } from "../components/ui";
import { figures, sourceWords } from "../components/SessionCard";
import { EXTRA, PEOPLE, type Person, type Workout } from "../lib/types";
import { SPORT } from "../lib/fun";
import type { LogTarget } from "../components/LogSheet";

const FEEL = ["", "awful", "meh", "okay", "good", "great"];
/** The planned session a workout counts for: logged on the day, or moved from another day. */
export function plannedFor(w: Workout) {
  const at = w.for ?? (w.planned_sid && w.planned_sid !== EXTRA ? { date: w.date, sid: w.planned_sid } : null);
  const s = at ? day(at.date, w.person).ss.find((x) => x.sid === at.sid) : undefined;
  return s && at ? { s, date: at.date } : null;
}
/** What you both did, newest first. One choice of who, nothing else to set. */
export function Log({ onLog }: { onLog: (t: LogTarget) => void }) {
  const { data, me } = useStore();
  const [who, setWho] = useState<Person | "all">("all");
  const [all, setAll] = useState(false);
  const since = addDays(today(), -13);
  const mineOrAll = data.workouts.filter((w) => who === "all" || w.person === who);
  const list = mineOrAll.filter((w) => all || w.date >= since).sort((a, b) => (b.date + (b.created_at ?? "")).localeCompare(a.date + (a.created_at ?? "")));
  const groups = new Map<string, typeof list>();
  list.forEach((w) => groups.set(w.date, [...(groups.get(w.date) ?? []), w]));
  const dayName = (d: string) => (d === today() ? "Today" : d === addDays(today(), -1) ? "Yesterday" : fmt(d, { weekday: "long", day: "numeric", month: "short" }));
  const opts: [Person | "all", string][] = [["all", "Both"], ...PEOPLE.map((p) => [p, p === me ? "Me" : p] as [Person, string])];
  return (
    <>
      <PageHead label="What you both did" title="Log"
        next={<button onClick={() => onLog({ date: today() })} className="btn-chrome grid size-11 place-items-center rounded-full" aria-label="Log a workout"><Plus size={20} /></button>} />

      <div className="mx-auto mt-5 grid w-fit grid-flow-col rounded-full border border-rule bg-sheet p-1" role="group" aria-label="Whose workouts">
        {opts.map(([v, l]) => <button key={v} aria-pressed={who === v} onClick={() => setWho(v)} className={`min-h-11 rounded-full px-5 text-[14px] font-medium ${who === v ? "bg-ink text-paper" : "text-ink2 hover:text-ink"}`}>{l}</button>)}
      </div>

      {list.length === 0 && <p className="mt-14 text-center text-[17px] text-ink2">Nothing in the last two weeks. Go get one.</p>}
      {[...groups].map(([d, ws]) => (
        <section key={d} className="mt-9">
          <h2 className="label text-center">{dayName(d)}</h2>
          <div className="mt-2">
            {ws.map((w) => {
              const pl = plannedFor(w), own = w.person === me, fig = figures(w, true);
              const small = [pl ? pl.s.t : "", pl && pl.date !== w.date ? `counts for ${fmt(pl.date, { weekday: "long" })}` : "", sourceWords(w), w.feel ? `felt ${FEEL[w.feel]}` : ""].filter(Boolean).join(" · ");
              return (
                <button key={w.id} disabled={!own} onClick={() => onLog({ date: w.date, session: pl?.s, existing: w })}
                  className={`hair flex w-full items-start gap-3 py-3.5 text-left first:border-t-0 ${own ? "hover:bg-sheet" : "cursor-default"}`}>
                  <span className="mt-0.5 text-ink2"><SportIcon sport={w.sport} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block"><b className="font-semibold">{w.person === me ? "You" : w.person} {w.status === "skipped" ? `skipped the ${SPORT[w.sport].label.toLowerCase()}` : SPORT[w.sport].verb.toLowerCase()}</b>{fig && w.status !== "skipped" && <span className="tab"> {fig}</span>}</span>
                    {small && <span className="block text-[13px] text-ink2">{small}</span>}
                    {w.notes && <span className="mt-1 block text-[15px] text-ink2">“{w.notes}”</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {!all && mineOrAll.some((w) => w.date < since) && <div className="mt-8 text-center"><button onClick={() => setAll(true)} className={`${btnQuiet} mx-auto !no-underline`}>Show earlier</button></div>}
    </>
  );
}
