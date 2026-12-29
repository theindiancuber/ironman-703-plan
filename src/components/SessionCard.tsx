import { useStore } from "../lib/store";
import type { Session } from "../lib/plan";
import { PEOPLE, type Person, type Workout } from "../lib/types";
import { logFor, sessionState, type SessState } from "../lib/stats";
import { fmt } from "../lib/dates";
import { Dot, Initial, Label, Stamp, btnPrimary, btnQuiet, btnSecondary, toast } from "./ui";
import type { LogTarget } from "./LogSheet";

export const STATE: Record<SessState, string> = { done: "Done", partial: "Part done", skipped: "Skipped", missed: "Missed", todo: "To do", optional: "Bonus", upcoming: "Upcoming" };
export const GLYPH: Record<SessState, string> = { done: "✓", partial: "½", skipped: "–", missed: "×", todo: "○", optional: "·", upcoming: "·" };
export const fmtDist = (w: Pick<Workout, "sport" | "distance_m">) => w.distance_m ? (w.sport === "swim" ? `${Math.round(w.distance_m).toLocaleString()} m` : `${(w.distance_m / 1000).toFixed(1)} km`) : "";
/** Numbers as figures: value in ink, unit muted. No mono, no dot separators. */
export function Metrics({ w, extra = false, className = "" }: { w: Workout; extra?: boolean; className?: string }) {
  if (w.status === "skipped") return <span className={`text-ink3 ${className}`}>Skipped</span>;
  const d = w.distance_m ? (w.sport === "swim" ? [Math.round(w.distance_m).toLocaleString(), "m"] : [(w.distance_m / 1000).toFixed(1), "km"]) : null;
  const t = w.duration_s ? [String(Math.round(w.duration_s / 60)), "min"] : null;
  const items: [string, string][] = [d, t, w.rpe ? ["RPE", String(w.rpe)] : null, extra && w.avg_hr ? [String(w.avg_hr), "bpm"] : null].filter(Boolean) as [string, string][];
  return (
    <span className={`inline-flex flex-wrap justify-end gap-x-4 gap-y-0.5 tab ${className}`}>
      {items.map(([a, b], i) => b === "m" || b === "km" || b === "min" || b === "bpm"
        ? <span key={i} className="whitespace-nowrap"><b className="font-medium text-ink">{a}</b> <span className="text-ink3">{b}</span></span>
        : <span key={i} className="whitespace-nowrap"><span className="text-ink3">{a}</span> <b className="font-medium text-ink">{b}</b></span>)}
      {!items.length && <span className="text-ink2">Done</span>}
    </span>
  );
}
const VERB = { swim: "swim", bike: "ride", run: "run", strength: "session", other: "session" } as const;

export function SessionBlock({ date, s, onLog }: { date: string; s: Session; onLog: (t: LogTarget) => void }) {
  const { data, me, backend, reload } = useStore();
  const st = sessionState(data, me, date, s), w = logFor(data, me, date, s.sid);
  async function undo() {
    if (!s.adjId) return;
    try { await backend.undoAdjustment(s.adjId); await reload(); toast("Back to the shared plan."); } catch (e) { toast("Couldn't undo it.", String((e as Error).message ?? e)); }
  }
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const canLog = st !== "upcoming" && !s.race;
  return (
    <article className="fade">
      <div className="flex items-center gap-2"><Dot sport={s.sport} /><Label>{s.sport === "strength" ? "Strength" : s.race ? "Race day" : s.sport} · {s.h}{s.mid ? " · bonus on Lean" : ""}</Label></div>
      <div className="relative mt-2 flex items-start justify-between gap-4">
        <h2 className="serif text-[44px] md:text-[56px]">{s.t}.</h2>
        {w && w.status !== "skipped" && <div className="-mt-2 shrink-0"><Stamp text={`${w.status === "done" ? "Done" : "Part"} · ${fmt(date, { day: "numeric", month: "short" })}`} /></div>}
      </div>

      {s.adj && (
        <div className="mt-3 border-l-2 border-signal pl-3">
          <Label className="!text-signal">Adjusted for you</Label>
          <p className="mt-1 text-[15px] text-ink2">{s.adj}</p>
          <button onClick={undo} className={`${btnQuiet} !min-h-9 text-[14px]`}>Undo this change</button>
        </div>
      )}

      <dl className="mt-5">
        {s.items.map(([a, b], i) => (
          <div key={i} className="hair grid gap-1 py-3 sm:grid-cols-[140px_1fr] sm:gap-4">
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
        {w?.notes && <div className="line-clamp-2 font-serif text-[17px] italic leading-snug text-ink2">“{w.notes}”</div>}
      </div>
      <div className="shrink-0 text-right text-[15px]">{w ? <Metrics w={w} /> : <span className={st === "missed" ? "text-run" : "text-ink3"}>{STATE[st]}</span>}</div>
    </div>
  );
}
