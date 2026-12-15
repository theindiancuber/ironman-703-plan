import { useState } from "react";
import confetti from "canvas-confetti";
import { Trash2 } from "lucide-react";
import { Sheet, SportIcon, toast } from "./ui";
import { useStore } from "../lib/store";
import type { Session, Sport } from "../lib/plan";
import type { Status, Workout } from "../lib/types";
import { cheer, nextMark, SPORT } from "../lib/fun";
import { km, mine, totals } from "../lib/stats";
import { today } from "../lib/dates";

const EFFORT = ["", "Very easy", "Easy", "Easy", "Moderate", "Steady", "Steady-hard", "Hard", "Very hard", "Max-ish", "All out"];
const FEEL = ["😫", "😕", "😐", "🙂", "🤩"];
const SPORTS: Sport[] = ["swim", "bike", "run", "strength", "other"];

export type LogTarget = { date: string; session?: Session; existing?: Workout };

export function LogSheet({ target, onClose }: { target: LogTarget | null; onClose: () => void }) {
  return <Sheet open={!!target} onClose={onClose} title={target?.existing ? "Edit workout" : target?.session ? "Log it" : "Add workout"}>{target && <Form key={JSON.stringify(target)} target={target} onClose={onClose} />}</Sheet>;
}

function Form({ target, onClose }: { target: LogTarget; onClose: () => void }) {
  const { backend, data, me, reload } = useStore();
  const { session: s, existing: e } = target;
  const [status, setStatus] = useState<Status>(e?.status ?? "done");
  const [sport, setSport] = useState<Sport>(e?.sport ?? s?.sport ?? "run");
  const [date, setDate] = useState(e?.date ?? target.date);
  const metres = sport === "swim";
  const initDist = e?.distance_m ?? (s?.distM ?? null);
  const [dist, setDist] = useState(initDist == null ? "" : String(metres ? initDist : +(initDist / 1000).toFixed(2)));
  const [mins, setMins] = useState(e?.duration_s != null ? String(Math.round(e.duration_s / 60)) : s?.min ? String(s.min) : "");
  const [rpe, setRpe] = useState(e?.rpe ?? 5);
  const [feel, setFeel] = useState<number | null>(e?.feel ?? null);
  const [notes, setNotes] = useState(e?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const skipped = status === "skipped";
  const hasDist = sport === "swim" || sport === "bike" || sport === "run";

  async function save() {
    setBusy(true);
    const d = parseFloat(dist), m = parseFloat(mins);
    const distance_m = skipped || !hasDist || isNaN(d) ? null : Math.round(metres ? d : d * 1000);
    try {
      await backend.saveWorkout({
        id: e?.id, date, sport, planned_sid: s?.sid ?? e?.planned_sid ?? null, status,
        distance_m, duration_s: skipped || isNaN(m) ? null : Math.round(m * 60),
        rpe: skipped ? null : rpe, feel, notes: notes.trim() || null,
      });
      await reload();
      if (!skipped) {
        if (!e) confetti({ particleCount: 120, spread: 75, origin: { y: 0.75 }, colors: ["#FF6B35", "#F7B32B", "#1FB5D6", "#2BD47D", "#F2506E"], disableForReducedMotion: true });
        const tot = totals(mine(data, me))[sport].m + (distance_m ?? 0) - (e?.distance_m ?? 0);
        const mk = distance_m ? nextMark(sport, tot) : null;
        toast(e ? "Updated ✓" : cheer(), mk ? `${km(tot)} km ${SPORT[sport].verb} so far: ${mk.pct}% of ${mk.name}` : undefined);
      } else toast("Logged as skipped", "No guilt. Tomorrow's a new session.");
      onClose();
    } catch (err) { toast("Couldn't save", String((err as Error).message)); }
    setBusy(false);
  }
  async function del() {
    if (!e || !confirm("Delete this workout?")) return;
    await backend.deleteWorkout(e.id); await reload(); toast("Deleted"); onClose();
  }

  const seg = "flex-1 min-h-12 rounded-xl font-semibold transition";
  return (
    <div className="space-y-5">
      {s && <div className="flex items-center gap-3 rounded-2xl bg-card2 p-3"><SportIcon sport={s.sport} race={s.race} /><div><div className="font-semibold">{s.t}</div><div className="text-sm text-mute">Plan: {s.h}</div></div></div>}
      {(s || e?.planned_sid) && (
        <div className="flex gap-2" role="radiogroup" aria-label="How did it go">
          {([["done", "✅ Did it"], ["partial", "🌓 Some of it"], ["skipped", "⏭️ Skipped"]] as [Status, string][]).map(([v, l]) => (
            <button key={v} role="radio" aria-checked={status === v} onClick={() => setStatus(v)} className={`${seg} ${status === v ? "sun-grad text-white" : "bg-card2 text-mute"}`}>{l}</button>
          ))}
        </div>
      )}
      {!s && !e?.planned_sid && (
        <div><Label>Sport</Label><div className="flex flex-wrap gap-2">{SPORTS.map((x) => (
          <button key={x} onClick={() => setSport(x)} className={`flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold ${sport === x ? "text-white" : "bg-card2 text-mute"}`} style={sport === x ? { background: `var(--${x})` } : undefined}><SportIcon sport={x} size={18} />{SPORT[x].label}</button>
        ))}</div></div>
      )}
      {!skipped && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {hasDist && <Field label={metres ? "Distance (m)" : "Distance (km)"}><input inputMode="decimal" value={dist} onChange={(x) => setDist(x.target.value)} placeholder={metres ? "e.g. 1100" : "e.g. 21.5"} className={inp} /></Field>}
            <Field label="Time (min)"><input inputMode="numeric" value={mins} onChange={(x) => setMins(x.target.value)} placeholder="e.g. 45" className={inp} /></Field>
          </div>
          {metres && <div className="-mt-3 flex flex-wrap gap-2">{[400, 750, 1000, 1500, 1900].map((v) => <button key={v} onClick={() => setDist(String(v))} className="rounded-full bg-card2 px-3 py-1.5 text-sm font-semibold text-mute">{v.toLocaleString()} m</button>)}</div>}
          <div>
            <Label>Effort: <b className="text-ink">{rpe}/10</b> <span className="text-mute">· {EFFORT[rpe]}</span></Label>
            <input type="range" min={1} max={10} value={rpe} onChange={(x) => setRpe(+x.target.value)} className="w-full" aria-label="Effort from 1 to 10" />
          </div>
        </>
      )}
      <div><Label>How did you feel?</Label><div className="flex justify-between gap-2">{FEEL.map((f, i) => (
        <button key={i} onClick={() => setFeel(feel === i + 1 ? null : i + 1)} aria-label={`Feeling ${i + 1} of 5`} aria-pressed={feel === i + 1} className={`grid aspect-square flex-1 place-items-center rounded-2xl text-3xl transition ${feel === i + 1 ? "scale-105 bg-card2 ring-2 ring-sun" : "bg-card2/50 grayscale-[.6]"}`}>{f}</button>
      ))}</div></div>
      <Field label="Notes (the coach reads these)"><textarea rows={2} value={notes} onChange={(x) => setNotes(x.target.value)} placeholder="Anything worth remembering: breathing, knee, weather…" className={inp} /></Field>
      <Field label="Date"><input type="date" value={date} max={today()} onChange={(x) => setDate(x.target.value)} className={inp} disabled={!!s} /></Field>
      <div className="flex gap-3 pt-1">
        {e && <button onClick={del} className="grid size-14 place-items-center rounded-2xl border border-line text-bad" aria-label="Delete workout"><Trash2 /></button>}
        <button disabled={busy} onClick={save} className="sun-grad min-h-14 flex-1 rounded-2xl font-display text-xl font-bold uppercase tracking-wide text-white disabled:opacity-60">{busy ? "Saving…" : "Save"}</button>
      </div>
    </div>
  );
}
const inp = "w-full rounded-xl border border-line bg-bg px-3 py-3 text-lg outline-none focus:border-sun disabled:opacity-60";
const Label = ({ children }: { children: React.ReactNode }) => <div className="mb-2 text-sm font-semibold text-mute">{children}</div>;
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="block"><Label>{label}</Label>{children}</label>;
