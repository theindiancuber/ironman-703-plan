import { useState } from "react";
import { useStore } from "../lib/store";
import { required, type Session } from "../lib/plan";
import { PEOPLE, type Person, type Workout } from "../lib/types";
import { dist, lastGarmin, levelOf, logFor, sessionState, STATES } from "../lib/stats";
import { fmt, today } from "../lib/dates";
import { SPORT } from "../lib/fun";
import { Label, More, SportIcon, btnPrimary, btnQuiet, btnSecondary, toast } from "./ui";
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
/** The one step worth showing before the rest: the main set, or the first step. */
const headline = (s: Session) => s.items.find(([a]) => /main|long|race|run\/walk|easy spin/i.test(a)) ?? s.items[0];

/** One session, on the centre line: what it is, how long, the button. Everything else is folded under "Full session". */
export function SessionBlock({ date, s, onLog }: { date: string; s: Session; onLog: (t: LogTarget) => void }) {
  const { data, me, backend, reload } = useStore();
  const [busy, setBusy] = useState(false);
  const st = sessionState(data, me, date, s), w = logFor(data, me, date, s.sid);
  const bonus = !!s.mid && !required(s, levelOf(data, me));
  const canLog = date <= today() && st !== "none";
  const garmin = lastGarmin(data, me), main = headline(s);
  async function undo() {
    if (!s.adjId) return;
    try { await backend.undoAdjustment(s.adjId); await reload(); toast("Back to the shared plan."); } catch (e) { toast("Couldn't undo it.", String((e as Error).message ?? e)); }
  }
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
      <h2 className="cond mt-2 text-[40px] md:text-[60px]">{s.t}</h2>
      {main && <p className="mx-auto mt-3 max-w-[46ch] text-[16px] md:text-[17px]">{s.items.length > 1 ? `${main[0]}: ` : ""}{main[1]}</p>}

      {canLog && !w && (
        <div className="mt-5 flex justify-center gap-3">
          <button disabled={busy} onClick={doneAsPlanned} className={`${btnPrimary} min-w-0 flex-1 sm:min-w-64 sm:flex-none`}>{busy ? "Saving…" : "Done as planned"}</button>
          <button onClick={() => onLog({ date, session: s })} className={btnSecondary}>Change</button>
        </div>
      )}
      {w && (
        <div className="mt-5">
          <div className="text-[17px] font-semibold">{STATES[w.status].mark} {w.status === "skipped" || figures(w) === "Done" ? STATES[w.status].label : `${STATES[w.status].label} · ${figures(w)}`}</div>
          {(w.for || sourceWords(w)) && <div className="mt-0.5 text-[14px] text-ink2">{[w.for ? `Counted from your ${SPORT[w.sport].label.toLowerCase()} on ${day3(w.date)}` : "", sourceWords(w)].filter(Boolean).join(" · ")}</div>}
          {w.notes && <p className="mx-auto mt-2 max-w-[46ch] text-[15px] text-ink2">{w.notes}</p>}
          <div className="mt-3 flex justify-center gap-3">
            <button onClick={() => onLog({ date: w.date, session: s, existing: w })} className={`${btnSecondary} !min-h-11`}>Edit</button>
            {w.for && <button onClick={() => onLog({ date, session: s })} className={btnQuiet}>Did this one too? Log it</button>}
          </div>
        </div>
      )}
      {s.minimum && !w && <p className="mt-3 text-[14px] text-ink2">Short on time? {s.minimum} It still counts.</p>}

      {s.adj && (
        <div className="mx-auto mt-5 max-w-md rounded-[14px] border border-rule p-4">
          <Label className="!text-ink">Adjusted for you</Label>
          <p className="mt-1 text-[15px] text-ink2">{s.adj}</p>
          <button onClick={undo} className={`${btnQuiet} text-[14px]`}>Undo this change</button>
        </div>
      )}

      {s.items.length > 0 && (
        <div className="mt-2">
          <More label="Full session">
            <dl className="mx-auto max-w-md text-left">
              {s.items.map(([a, b], i) => (
                <div key={i} className="hair grid gap-1 py-3 first:border-t-0 sm:grid-cols-[130px_1fr] sm:gap-4">
                  <dt className="label pt-0.5">{a}</dt><dd className="text-[15px]">{b}</dd>
                </div>
              ))}
            </dl>
            {garmin && !w && <p className="mt-2 text-[14px] text-ink2">Garmin last sent a workout on {day3(garmin)}.</p>}
          </More>
        </div>
      )}

      {PEOPLE.filter((p) => p !== me).map((p) => <Teammate key={p} p={p} date={date} s={s} />)}
    </article>
  );
}
/** What your teammate did with the same session, in one line. Never a comparison. */
function Teammate({ p, date, s }: { p: Person; date: string; s: Session }) {
  const { data } = useStore();
  const w = logFor(data, p, date, s.sid), st = sessionState(data, p, date, s);
  if (st === "none" || st === "upcoming" || st === "bonus") return null;
  return (
    <p className="mt-1 text-[15px] text-ink2">
      <span className="font-semibold text-ink">{p}</span> · {w ? (w.status === "skipped" ? "skipped this one" : `${STATES[w.status].label.toLowerCase()} · ${figures(w)}`) : STATES[st].label.toLowerCase()}
    </p>
  );
}
