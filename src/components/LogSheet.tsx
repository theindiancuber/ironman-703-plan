import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Label, Scale, Sheet, SportIcon, btnPrimary, toast } from "./ui";
import { useStore } from "../lib/store";
import { day, type Session, type Sport } from "../lib/plan";
import { EXTRA, type Status, type Workout } from "../lib/types";
import { SPORT } from "../lib/fun";
import { openMatch } from "../lib/stats";
import { fmt, today } from "../lib/dates";
import { sessionLine } from "./SessionCard";

const EFFORT = ["", "Very easy", "Easy", "Easy", "Moderate", "Steady", "Steady-hard", "Hard", "Very hard", "Near max", "All out"];
const FEEL = ["Awful", "Meh", "Okay", "Good", "Great"];
const SPORTS: Sport[] = ["swim", "bike", "run", "strength", "other"];
export type LogTarget = { date: string; session?: Session; existing?: Workout };

export function LogSheet({ target, onClose }: { target: LogTarget | null; onClose: () => void }) {
  const t = target?.existing ? "Edit workout" : target?.session ? target.session.t : "Extra workout";
  return <Sheet open={!!target} onClose={onClose} title={t}>{target && <Form key={`${target.date}|${target.session?.sid}|${target.existing?.id}`} target={target} onClose={onClose} />}</Sheet>;
}

function Form({ target, onClose }: { target: LogTarget; onClose: () => void }) {
  const { backend, data, me, reload } = useStore();
  const { session: s, existing: e } = target;
  // A workout with its own planned session on its own day. Anything else is "unplanned" and may count for an open session.
  const direct = e ? !!e.planned_sid && e.planned_sid !== EXTRA && !e.for : !!s;
  const [status, setStatus] = useState<Status>(e?.status ?? "done");
  const [sport, setSport] = useState<Sport>(e?.sport ?? s?.sport ?? "run");
  const [date, setDate] = useState(e?.date ?? target.date);
  const metres = sport === "swim";
  const initDist = e ? e.distance_m : s?.distM ?? null;
  const [dist, setDist] = useState(initDist == null ? "" : String(metres ? initDist : +(initDist / 1000).toFixed(2)));
  const [mins, setMins] = useState(e ? (e.duration_s != null ? String(Math.round(e.duration_s / 60)) : "") : s?.min ? String(s.min) : "");
  // A one-tap log holds the planned numbers; treat those as untouched so "Some of it" clears them.
  const asPlanned = !!e && !!s && Number(e.distance_m ?? 0) === (s.distM ?? 0) && (e.duration_s ?? 0) === s.min * 60;
  const [touched, setTouched] = useState(!!e && !asPlanned);
  const [rpe, setRpe] = useState<number | null>(e?.rpe ?? null); // never invented: empty until the slider is moved
  const [feel, setFeel] = useState<number | null>(e?.feel ?? null);
  const [notes, setNotes] = useState(e?.notes ?? "");
  const [count, setCount] = useState(e ? e.planned_sid !== EXTRA : true);
  const [busy, setBusy] = useState(false);
  const skipped = status === "skipped";
  const hasDist = sport === "swim" || sport === "bike" || sport === "run";
  // Where an unplanned workout counts: the session it already counts for, or the first open one of this sport this week.
  const kept = e?.for ? { date: e.for.date, s: day(e.for.date, me).ss.find((x) => x.sid === e.for!.sid) } : null;
  const match = direct ? null : kept?.s ? { date: kept.date, s: kept.s } : openMatch(data, me, date, sport);
  const matchDay = match ? (match.date === date ? "this day's" : `${fmt(match.date, { weekday: "long" })}'s`) : "";

  function pickStatus(v: number) {
    const next = (["done", "partial", "skipped"] as Status[])[v - 1];
    // "Some of it" must not keep the full planned numbers by accident.
    if (next === "partial" && !touched) { setDist(""); setMins(""); }
    if (next === "done" && !touched && s) { setDist(s.distM == null ? "" : String(metres ? s.distM : +(s.distM / 1000).toFixed(2))); setMins(s.min ? String(s.min) : ""); }
    setStatus(next);
  }
  async function save() {
    setBusy(true);
    const d = parseFloat(dist), m = parseFloat(mins);
    const distance_m = skipped || !hasDist || isNaN(d) ? null : Math.round(metres ? d : d * 1000);
    // Plan link: keep what an edited workout had; a new planned log takes its session; an unplanned one links to a
    // session on the same day, is left open to count for another day (stats.ts), or is marked as a plain extra.
    const planned_sid = direct ? (e ? e.planned_sid : s!.sid) : !count ? EXTRA : match && match.date === date ? match.s.sid : null;
    try {
      await backend.saveWorkout({ id: e?.id, date, sport, planned_sid, status, distance_m, duration_s: skipped || isNaN(m) ? null : Math.round(m * 60), rpe: skipped ? null : rpe, feel, notes: notes.trim() || null });
      await reload();
      if (skipped) toast("Logged as skipped.", "No guilt. Next session.");
      else if (e) toast("Updated.");
      else if (!direct) toast("Saved.", match && count ? `Counts as ${matchDay} ${match.s.t.toLowerCase()}.` : "Logged as an extra.");
      onClose();
    } catch (err) { toast("Couldn't save.", "Check your connection and try again."); console.error(err); }
    setBusy(false);
  }
  async function del() {
    if (!e || !window.confirm("Delete this workout?")) return;
    try { await backend.deleteWorkout(e.id); await reload(); toast("Deleted."); onClose(); } catch (err) { toast("Couldn't delete.", "Check your connection and try again."); console.error(err); }
  }

  return (
    <div className="space-y-6">
      {s && <div className="hair flex items-center gap-2 pt-3 text-ink2"><SportIcon sport={s.sport} /><Label>Plan · {sessionLine(s)}</Label></div>}
      {e?.source === "garmin" && <p className="text-[14px] text-ink2">From Garmin. The next sync can replace the notes, distance and time you change here.</p>}
      {(s || direct) && (
        <Group label="How did it go"><Scale label="How did it go" value={status === "done" ? 1 : status === "partial" ? 2 : 3} onChange={pickStatus} words={["Did it", "Some of it", "Skipped"]} cols={3} /></Group>
      )}
      {!s && !direct && (
        <Group label="Sport"><div className="flex flex-wrap gap-2">{SPORTS.map((x) => (
          <button key={x} type="button" aria-pressed={sport === x} onClick={() => setSport(x)} className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${sport === x ? "border-ink bg-ink text-paper" : "border-ink2 text-ink2"}`}><SportIcon sport={x} size={18} />{SPORT[x].label}</button>
        ))}</div></Group>
      )}
      {!skipped && (
        <>
          <div className="grid grid-cols-2 gap-4">
            {hasDist && <Field label={metres ? "Distance · m" : "Distance · km"}><input inputMode="decimal" value={dist} onChange={(x) => { setDist(x.target.value); setTouched(true); }} placeholder={metres ? "800" : "21.5"} className={`${inp} num !text-5xl`} /></Field>}
            <Field label="Time · min"><input inputMode="numeric" value={mins} onChange={(x) => { setMins(x.target.value); setTouched(true); }} placeholder="45" className={`${inp} num !text-5xl`} /></Field>
          </div>
          {metres && <div className="-mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick distances">{[...new Set([200, 400, s?.distM ?? 750, 1000, 1500, 1900])].sort((a, b) => a - b).map((v) => <button key={v} type="button" onClick={() => { setDist(String(v)); setTouched(true); }} className="min-h-11 rounded-full border border-ink2 px-3.5 text-[13px] text-ink2 tab">{v.toLocaleString()} m</button>)}</div>}
          <Field label={rpe ? `Effort · ${rpe} of 10 · ${EFFORT[rpe]}` : "Effort · not set, slide to set"}><input type="range" min={1} max={10} value={rpe ?? 5} onChange={(x) => setRpe(+x.target.value)} onPointerDown={() => rpe ?? setRpe(5)} className={`h-11 w-full ${rpe ? "" : "opacity-50"}`} aria-label="Effort from 1 to 10" aria-valuetext={rpe ? `${rpe} of 10, ${EFFORT[rpe]}` : "not set"} /></Field>
        </>
      )}
      <Group label="How you felt"><Scale label="How you felt" value={feel} onChange={setFeel} words={FEEL} /></Group>
      <Field label="Notes"><textarea rows={2} value={notes} onChange={(x) => setNotes(x.target.value)} placeholder="Breathing, knee, weather…" className={`${inp} !text-[17px]`} /></Field>
      {!s && !direct && <Field label="Date"><input type="date" value={date} max={today()} onChange={(x) => x.target.value && setDate(x.target.value)} className={inp} /></Field>}
      {match && !skipped && (
        <label className="flex min-h-11 items-center gap-3 text-[15px]"><input type="checkbox" checked={count} onChange={(x) => setCount(x.target.checked)} className="size-5 accent-[var(--ink)]" /><span>Count it as {matchDay} <b className="font-semibold">{match.s.t.toLowerCase()}</b></span></label>
      )}
      <div className="flex gap-3 pt-1">
        {e && <button type="button" onClick={del} className="grid size-13 shrink-0 place-items-center rounded-full border border-ink2" aria-label="Delete workout"><Trash2 size={18} /></button>}
        <button type="button" disabled={busy} onClick={save} className={`${btnPrimary} flex-1`}>{busy ? "Saving…" : e ? "Save changes" : "Save workout"}</button>
      </div>
    </div>
  );
}
const inp = "w-full border-0 border-b border-ink2 bg-transparent px-0 py-2 text-lg outline-none placeholder:text-miss focus:border-ink focus:border-b-2";
// A label wraps one input only. Groups of buttons get a heading instead, so tapping the question changes nothing.
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="block"><Label className="mb-2">{label}</Label>{children}</label>;
const Group = ({ label, children }: { label: string; children: React.ReactNode }) => <div><Label className="mb-2">{label}</Label>{children}</div>;
