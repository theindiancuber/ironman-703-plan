import { useState } from "react";
import { useStore } from "../lib/store";
import { required, type Session } from "../lib/plan";
import type { Workout } from "../lib/types";
import { dist, lastGarmin, levelOf, logFor, sessionState, STATES } from "../lib/stats";
import { fmt, today } from "../lib/dates";
import { SPORT } from "../lib/fun";
import { Label, SportIcon, btnPrimary, btnQuiet, toast } from "./ui";
import type { LogTarget } from "./LogSheet";

/** A workout's figures in words: "700 m · 32 min · effort 5". */
export function figures(w: Workout, extra = false) {
  if (w.status === "skipped") return "Skipped";
  return [w.distance_m ? dist(w.sport, w.distance_m) : "", w.duration_s ? `${Math.round(w.duration_s / 60)} min` : "", w.rpe ? `effort ${w.rpe}` : "", extra && w.avg_hr ? `${w.avg_hr} bpm` : ""].filter(Boolean).join(" · ") || "Done";
}
export const sourceWords = (w: Workout) => (w.garmin ? "From Garmin, with your notes" : w.source === "garmin" ? "From Garmin" : w.source === "strava" ? "From Strava" : "");
const day3 = (d: string) => fmt(d, { weekday: "short", day: "numeric", month: "short" });
/** "Swim · 800 m · about 35 min": every session shows how long it takes. */
export const sessionLine = (s: Session) => `${s.race ? "Race day" : SPORT[s.sport].label} · ${s.h}${s.sport === "swim" && s.min ? ` · about ${s.min} min` : ""}`;

/** What is due: its sport and length, its name, and one button. Nothing else. */
export function SessionHero({ date, s, onLog }: { date: string; s: Session; onLog: (t: LogTarget) => void }) {
  const { data, me, backend, reload } = useStore();
  const [busy, setBusy] = useState(false);
  const st = sessionState(data, me, date, s), w = logFor(data, me, date, s.sid);
  const bonus = !!s.mid && !required(s, levelOf(data, me));
  const canLog = date <= today() && st !== "none";
  // One tap: log the session with the planned numbers. Garmin's numbers replace them when they arrive.
  async function doneAsPlanned() {
    setBusy(true);
    try {
      await backend.saveWorkout({ date, sport: s.sport, planned_sid: s.sid, status: "done", distance_m: s.distM ?? null, duration_s: s.min ? s.min * 60 : null, rpe: null, feel: null, notes: null });
      await reload();
    } catch (e) { toast("Couldn't save.", "Check your connection and try again."); console.error(e); }
    setBusy(false);
  }
  return (
    <article className="text-center">
      <div className="flex items-center justify-center gap-2 text-ink2"><SportIcon sport={s.sport} /><Label>{sessionLine(s)}{bonus ? " · bonus" : ""}</Label></div>
      <h2 className="cond mt-3 text-[44px] md:text-[68px]">{s.t}</h2>
      {s.adj && <p className="mx-auto mt-3 max-w-[46ch] text-[14px] text-ink2">Adjusted for you: {s.adj}</p>}

      {canLog && !w && (
        <div className="mt-7 md:mt-9">
          <button disabled={busy} onClick={doneAsPlanned} className={`${btnPrimary} w-full max-w-[300px]`}>{busy ? "Saving…" : "Done as planned"}</button>
          <div><button onClick={() => onLog({ date, session: s })} className={`${btnQuiet} mx-auto mt-1 !no-underline`}>Log it differently</button></div>
        </div>
      )}
      {w && (
        <div className="mt-6 md:mt-8">
          <div className="text-[17px] font-semibold">{STATES[w.status].mark} {w.status === "skipped" || figures(w) === "Done" ? STATES[w.status].label : `${STATES[w.status].label} · ${figures(w)}`}</div>
          {(w.for || sourceWords(w)) && <div className="mt-1 text-[14px] text-ink2">{[w.for ? `Counted from your ${SPORT[w.sport].label.toLowerCase()} on ${day3(w.date)}` : "", sourceWords(w)].filter(Boolean).join(" · ")}</div>}
          <div className="mt-1 flex justify-center gap-6">
            <button onClick={() => onLog({ date: w.date, session: s, existing: w })} className={`${btnQuiet} !no-underline`}>Edit</button>
            {w.for && <button onClick={() => onLog({ date, session: s })} className={`${btnQuiet} !no-underline`}>Did this one too? Log it</button>}
          </div>
        </div>
      )}
    </article>
  );
}

/** Everything about a session that is not needed first up: the steps, the short version, your note, Garmin. */
export function SessionDetails({ date, s }: { date: string; s: Session }) {
  const { data, me, backend, reload } = useStore();
  const w = logFor(data, me, date, s.sid), garmin = lastGarmin(data, me);
  async function undo() {
    if (!s.adjId) return;
    try { await backend.undoAdjustment(s.adjId); await reload(); toast("Back to the shared plan."); } catch (e) { toast("Couldn't undo it.", String((e as Error).message ?? e)); }
  }
  return (
    <div className="text-left">
      <dl>
        {s.items.map(([a, b], i) => (
          <div key={i} className="hair grid gap-1 py-3 first:border-t-0 sm:grid-cols-[130px_1fr] sm:gap-4">
            <dt className="label pt-0.5">{a}</dt><dd className="text-[15px]">{b}</dd>
          </div>
        ))}
      </dl>
      {s.minimum && <p className="hair pt-3 text-[15px] text-ink2">Short on time? {s.minimum} It still counts.</p>}
      {w?.notes && <p className="mt-3 text-[15px] text-ink2">Your note: {w.notes}</p>}
      {s.adjId && <button onClick={undo} className={`${btnQuiet} text-[14px]`}>Undo the change made for you</button>}
      {garmin && !w && <p className="mt-3 text-[14px] text-ink2">Garmin last sent a workout on {day3(garmin)}.</p>}
    </div>
  );
}
