import { useStore } from "../lib/store";
import type { Session } from "../lib/plan";
import { PEOPLE, type Person, type Workout } from "../lib/types";
import { logFor, sessionState, type SessState } from "../lib/stats";
import { fmt, hms } from "../lib/dates";
import { Dot, Initial, Label, Stamp, btnPrimary, btnSecondary } from "./ui";
import type { LogTarget } from "./LogSheet";

export const STATE: Record<SessState, string> = { done: "Done", partial: "Part done", skipped: "Skipped", missed: "Missed", todo: "To do", optional: "Bonus", upcoming: "Upcoming" };
export const GLYPH: Record<SessState, string> = { done: "✓", partial: "½", skipped: "–", missed: "×", todo: "○", optional: "·", upcoming: "·" };
export const fmtDist = (w: Pick<Workout, "sport" | "distance_m">) => w.distance_m ? (w.sport === "swim" ? `${Math.round(w.distance_m).toLocaleString()} m` : `${(w.distance_m / 1000).toFixed(1)} km`) : "";
export const summary = (w: Workout) => w.status === "skipped" ? "Skipped" : [fmtDist(w), w.duration_s ? hms(w.duration_s) : "", w.rpe ? `RPE ${w.rpe}` : ""].filter(Boolean).join(" · ") || "Done";
const VERB = { swim: "swim", bike: "ride", run: "run", strength: "session", other: "session" } as const;

export function SessionBlock({ date, s, onLog }: { date: string; s: Session; onLog: (t: LogTarget) => void }) {
  const { data, me } = useStore();
  const st = sessionState(data, me, date, s), w = logFor(data, me, date, s.sid);
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const canLog = st !== "upcoming" && !s.race;
  return (
    <article className="fade">
      <div className="flex items-center gap-2"><Dot sport={s.sport} /><Label>{s.sport === "strength" ? "Strength" : s.race ? "Race day" : s.sport} · {s.h}{s.mid ? " · bonus on Lean" : ""}</Label></div>
      <div className="relative mt-2 flex items-start justify-between gap-4">
        <h2 className="serif text-[44px] md:text-[56px]">{s.t}.</h2>
        {w && w.status !== "skipped" && <div className="-mt-2 shrink-0"><Stamp text={`${w.status === "done" ? "Done" : "Part"} · ${fmt(date, { day: "numeric", month: "short" })}`} /></div>}
      </div>

      <dl className="mt-5">
        {s.items.map(([a, b], i) => (
          <div key={i} className="hair grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
            <dt className="label pt-0.5">{a}</dt><dd className="text-[15px]">{b}</dd>
          </div>
        ))}
      </dl>
      {s.minimum && <p className="hair pt-3 font-serif text-xl italic text-ink2">Short on time? {s.minimum} It still counts.</p>}

      <div className="mt-6 startline">
        {people.map((p) => <PersonRow key={p} p={p} date={date} s={s} />)}
      </div>
      {canLog && (
        <div className="mt-5 flex gap-3">
          {w ? <button onClick={() => onLog({ date, session: s, existing: w })} className={btnSecondary}>Edit your {VERB[s.sport]}</button>
             : <button onClick={() => onLog({ date, session: s })} className={`${btnPrimary} w-full sm:w-auto`}>Log your {VERB[s.sport]}</button>}
        </div>
      )}
    </article>
  );
}
function PersonRow({ p, date, s }: { p: Person; date: string; s: Session }) {
  const { data, me } = useStore();
  const w = logFor(data, p, date, s.sid), st = sessionState(data, p, date, s);
  return (
    <div className="hair flex min-h-14 items-center gap-3 py-2 first:border-t-0">
      <Initial p={p} />
      <div className="min-w-0 flex-1">
        <div className="font-medium">{p === me ? "You" : p}</div>
        {w?.notes && <div className="truncate font-serif text-[17px] italic text-ink2">“{w.notes}”</div>}
      </div>
      <div className="text-right font-mono text-[13px] tab">{w ? <span className={w.status === "done" ? "" : "text-ink2"}>{summary(w)}</span> : <span className={st === "missed" ? "text-run" : "text-ink3"}>{STATE[st]}</span>}</div>
    </div>
  );
}
