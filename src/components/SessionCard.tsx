import { useState } from "react";
import { useStore } from "../lib/store";
import { required, type Session, type Sport } from "../lib/plan";
import type { Workout } from "../lib/types";
import { dist, lastGarmin, levelOf, logFor, sessionState } from "../lib/stats";
import { fmt, today } from "../lib/dates";
import { SPORT } from "../lib/fun";
import { SportIcon, btnPrimary, btnQuiet, toast } from "./ui";
import type { LogTarget } from "./LogSheet";

/** A workout's figures in words: "700 m · 32 min · effort 5". Empty when there are none. */
export function figures(w: Workout, extra = false) {
  return [w.distance_m ? dist(w.sport, w.distance_m) : "", w.duration_s ? `${Math.round(w.duration_s / 60)} min` : "", w.rpe ? `effort ${w.rpe}` : "", extra && w.avg_hr ? `${w.avg_hr} bpm` : ""].filter(Boolean).join(" · ");
}
export const sourceWords = (w: Workout) => (w.garmin || w.source === "garmin" ? "from Garmin" : w.source === "strava" ? "from Strava" : "");
const day3 = (d: string) => fmt(d, { weekday: "short", day: "numeric", month: "short" });
/** "Swim · 800 m · about 35 min": every session shows how long it takes. */
export const sessionLine = (s: Session) => `${s.race ? "Race day" : SPORT[s.sport].label} · ${s.h}${s.sport === "swim" && s.min ? ` · about ${s.min} min` : ""}`;
/** The movement, in one word. This is what the day asks for; the exact session is there if you want it. */
export const MOVE: Record<Sport, string> = { swim: "Swim", bike: "Ride", run: "Run", strength: "Lift", other: "" };
export const moveOf = (s: Session) => (s.race ? "Race day" : MOVE[s.sport] || s.t);
const mins = (s: Session) => (s.min ? (s.min >= 90 ? `about ${Math.round(s.min / 6) / 10} hrs` : `about ${s.min} min`) : s.h);

/** What is due: the movement, roughly how long, and one button. The plan itself waits below. */
export function SessionHero({ date, s, onLog }: { date: string; s: Session; onLog: (t: LogTarget) => void }) {
  const { data, me, backend, reload } = useStore();
  const [busy, setBusy] = useState(false);
  const st = sessionState(data, me, date, s), w = logFor(data, me, date, s.sid);
  const bonus = !!s.mid && !required(s, levelOf(data, me));
  const canLog = date <= today() && st !== "none";
  // One tap marks it done. No numbers are invented: Garmin fills them in when the workout arrives.
  async function didIt() {
    setBusy(true);
    try {
      await backend.saveWorkout({ date, sport: s.sport, planned_sid: s.sid, status: "done", distance_m: null, duration_s: null, rpe: null, feel: null, notes: null });
      await reload();
    } catch (e) { toast("Couldn't save.", "Check your connection and try again."); console.error(e); }
    setBusy(false);
  }
  const fig = w ? figures(w) : "";
  return (
    <article className="text-center">
      <h2 className="disp hero-word">{moveOf(s)}</h2>
      <p className="mt-3 flex items-center justify-center gap-2 text-[15px] text-ink2 md:text-[16px]"><SportIcon sport={s.sport} size={18} />{mins(s)}{bonus ? " · bonus, only if you feel like it" : ""}</p>
      {s.adj && <p className="mx-auto mt-2 max-w-[46ch] text-[14px] text-ink2">Adjusted for you: {s.adj}</p>}

      {canLog && !w && (
        <div className="mt-7 md:mt-9">
          <button disabled={busy} onClick={didIt} className={`${btnPrimary} w-full max-w-[280px]`}>{busy ? "Saving…" : "Did it"}</button>
          <div><button onClick={() => onLog({ date, session: s })} className={`${btnQuiet} mx-auto mt-1 !no-underline`}>Add details, or skip</button></div>
        </div>
      )}
      {w && (
        <div className="mt-6 md:mt-8">
          <div className="text-[19px] font-semibold">{w.status === "skipped" ? "Skipped. On to the next one." : w.status === "partial" ? "Some of it. Still counts." : "Done. Nice one."}</div>
          {(fig || w.for || sourceWords(w)) && <div className="mt-1 text-[14px] text-ink2 tab">{[fig, w.for ? `counted from ${day3(w.date)}` : "", sourceWords(w)].filter(Boolean).join(" · ")}</div>}
          <div className="mt-1 flex justify-center gap-6">
            <button onClick={() => onLog({ date: w.date, session: s, existing: w })} className={`${btnQuiet} !no-underline`}>Edit</button>
            {w.for && <button onClick={() => onLog({ date, session: s })} className={`${btnQuiet} !no-underline`}>Did this one too? Log it</button>}
          </div>
        </div>
      )}
    </article>
  );
}

/** The plan for the session, for when you go looking: the steps, the short version, your note, Garmin. */
export function SessionDetails({ date, s }: { date: string; s: Session }) {
  const { data, me, backend, reload } = useStore();
  const w = logFor(data, me, date, s.sid), garmin = lastGarmin(data, me);
  async function undo() {
    if (!s.adjId) return;
    try { await backend.undoAdjustment(s.adjId); await reload(); toast("Back to the shared plan."); } catch (e) { toast("Couldn't undo it.", String((e as Error).message ?? e)); }
  }
  return (
    <div className="text-left">
      <p className="pb-3 font-semibold">{s.t} <span className="font-normal text-ink2">· {s.h}</span></p>
      <dl>
        {s.items.map(([a, b], i) => (
          <div key={i} className="hair grid gap-1 py-3 sm:grid-cols-[130px_1fr] sm:gap-4">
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
