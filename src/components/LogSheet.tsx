import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Dot, Label, Scale, Sheet, btnPrimary, toast } from "./ui";
import { useStore } from "../lib/store";
import type { Session, Sport } from "../lib/plan";
import type { Status, Workout } from "../lib/types";
import { cheer, nextMark, SPORT } from "../lib/fun";
import { km, mine, totals } from "../lib/stats";
import { today } from "../lib/dates";

const EFFORT = ["", "Very easy", "Easy", "Easy", "Moderate", "Steady", "Steady-hard", "Hard", "Very hard", "Near max", "All out"];
const FEEL = ["Awful", "Meh", "Okay", "Good", "Great"];
const SPORTS: Sport[] = ["swim", "bike", "run", "strength", "other"];
export type LogTarget = { date: string; session?: Session; existing?: Workout };

export function LogSheet({ target, onClose }: { target: LogTarget | null; onClose: () => void }) {
  const t = target?.existing ? "Edit workout." : target?.session ? `${target.session.t}.` : "Extra workout.";
  return <Sheet open={!!target} onClose={onClose} title={t}>{target && <Form key={JSON.stringify(target)} target={target} onClose={onClose} />}</Sheet>;
}

function Form({ target, onClose }: { target: LogTarget; onClose: () => void }) {
  const { backend, data, me, reload } = useStore();
  const { session: s, existing: e } = target;
  const [status, setStatus] = useState<Status>(e?.status ?? "done");
  const [sport, setSport] = useState<Sport>(e?.sport ?? s?.sport ?? "run");
  const [date, setDate] = useState(e?.date ?? target.date);
  const metres = sport === "swim";
  const initDist = e?.distance_m ?? s?.distM ?? null;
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
      await backend.saveWorkout({ id: e?.id, date, sport, planned_sid: s?.sid ?? e?.planned_sid ?? null, status, distance_m, duration_s: skipped || isNaN(m) ? null : Math.round(m * 60), rpe: skipped ? null : rpe, feel, notes: notes.trim() || null });
      await reload();
      if (skipped) toast("Logged as skipped.", "No guilt. Next session.");
      else {
        const tot = totals(mine(data, me))[sport].m + (distance_m ?? 0) - (e?.distance_m ?? 0);
        const mk = distance_m ? nextMark(sport, tot) : null;
        toast(e ? "Updated." : cheer(), mk ? `${km(tot)} km ${SPORT[sport].verb} · ${mk.pct}% of ${mk.name}` : undefined);
      }
      onClose();
    } catch (err) { toast("Couldn't save.", String((err as Error).message)); }
    setBusy(false);
  }
  async function del() {
    if (!e || !window.confirm("Delete this workout?")) return;
    await backend.deleteWorkout(e.id); await reload(); toast("Deleted."); onClose();
  }

  return (
    <div className="space-y-6">
      {s && <div className="startline flex items-center gap-2 pt-3"><Dot sport={s.sport} /><Label>Plan · {s.h}</Label></div>}
      {(s || e?.planned_sid) && (
        <Field label="How did it go"><Scale label="How did it go" value={status === "done" ? 1 : status === "partial" ? 2 : 3} onChange={(v) => setStatus((["done", "partial", "skipped"] as Status[])[v - 1])} words={["Did it", "Some of it", "Skipped"]} cols={3} /></Field>
      )}
      {!s && !e?.planned_sid && (
        <Field label="Sport"><div className="flex flex-wrap gap-2">{SPORTS.map((x) => (
          <button key={x} onClick={() => setSport(x)} className={`flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium ${sport === x ? "border-ink bg-ink text-paper" : "border-rule text-ink2"}`}><Dot sport={x} />{SPORT[x].label}</button>
        ))}</div></Field>
      )}
      {!skipped && (
        <>
          <div className="grid grid-cols-2 gap-4">
            {hasDist && <Field label={metres ? "Distance · m" : "Distance · km"}><input inputMode="decimal" value={dist} onChange={(x) => setDist(x.target.value)} placeholder={metres ? "1100" : "21.5"} className={`${inp} num !text-5xl`} /></Field>}
            <Field label="Time · min"><input inputMode="numeric" value={mins} onChange={(x) => setMins(x.target.value)} placeholder="45" className={`${inp} num !text-5xl`} /></Field>
          </div>
          {metres && <div className="-mt-3 flex flex-wrap gap-2">{[400, 750, 1000, 1500, 1900].map((v) => <button key={v} onClick={() => setDist(String(v))} className="min-h-9 rounded-full border border-rule px-3 font-mono text-[12px] text-ink2 tab">{v.toLocaleString()} m</button>)}</div>}
          <Field label={`Effort · ${rpe}/10 · ${EFFORT[rpe]}`}><input type="range" min={1} max={10} value={rpe} onChange={(x) => setRpe(+x.target.value)} className="w-full" aria-label="Effort from 1 to 10" /></Field>
        </>
      )}
      <Field label="How you felt"><Scale label="How you felt" value={feel} onChange={setFeel} words={FEEL} /></Field>
      <Field label="Notes · the coach reads these"><textarea rows={2} value={notes} onChange={(x) => setNotes(x.target.value)} placeholder="Breathing, knee, weather…" className={`${inp} font-serif !text-xl`} /></Field>
      {!s && <Field label="Date"><input type="date" value={date} max={today()} onChange={(x) => setDate(x.target.value)} className={inp} /></Field>}
      <div className="flex gap-3 pt-1">
        {e && <button onClick={del} className="grid size-13 shrink-0 place-items-center rounded-full border border-rule text-run" aria-label="Delete workout"><Trash2 size={18} /></button>}
        <button disabled={busy} onClick={save} className={`${btnPrimary} flex-1`}>{busy ? "Saving…" : e ? "Save changes" : "Save workout"}</button>
      </div>
    </div>
  );
}
const inp = "w-full border-0 border-b border-ink bg-transparent px-0 py-2 text-lg outline-none placeholder:text-ink3 focus:border-signal";
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="block"><Label className="mb-2">{label}</Label>{children}</label>;
