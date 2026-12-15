import { useState } from "react";
import { Check, ChevronDown, Pencil, Plus } from "lucide-react";
import { Avatar, SportBadge } from "./ui";
import { useStore } from "../lib/store";
import type { Session } from "../lib/plan";
import { PEOPLE, type Person, type Workout } from "../lib/types";
import { logFor, sessionState, type SessState } from "../lib/stats";
import { hms } from "../lib/dates";
import type { LogTarget } from "./LogSheet";

export const STATE: Record<SessState, { t: string; cls: string }> = {
  done: { t: "Done", cls: "bg-ok/15 text-ok" },
  partial: { t: "Some", cls: "bg-sun2/15 text-sun2" },
  skipped: { t: "Skipped", cls: "bg-card2 text-mute" },
  missed: { t: "Missed", cls: "bg-bad/15 text-bad" },
  todo: { t: "To do", cls: "bg-sun/15 text-sun" },
  optional: { t: "Bonus", cls: "bg-card2 text-mute" },
  upcoming: { t: "Upcoming", cls: "bg-card2 text-mute" },
};
export const summary = (w: Workout) => {
  if (w.status === "skipped") return "Skipped";
  const bits: string[] = [];
  if (w.distance_m) bits.push(w.sport === "swim" ? `${Math.round(w.distance_m).toLocaleString()} m` : `${(w.distance_m / 1000).toFixed(1)} km`);
  if (w.duration_s) bits.push(hms(w.duration_s));
  if (w.rpe) bits.push(`RPE ${w.rpe}`);
  return bits.join(" · ") || (w.status === "partial" ? "Some of it" : "Done");
};

export function SessionCard({ date, s, onLog, big }: { date: string; s: Session; onLog: (t: LogTarget) => void; big?: boolean }) {
  const { data, me } = useStore();
  const [open, setOpen] = useState(false);
  const st = sessionState(data, me, date, s), w = logFor(data, me, date, s.sid);
  const others = PEOPLE.filter((p) => p !== me);
  const canLog = st !== "upcoming" && !s.race;
  return (
    <div className={`rise overflow-hidden rounded-3xl border border-line bg-card ${st === "done" ? "ring-1 ring-ok/40" : ""}`}>
      <div className="h-1.5" style={{ background: s.race ? "linear-gradient(90deg,var(--swim),var(--bike),var(--run))" : `var(--${s.sport})` }} />
      <div className="p-4 md:p-5">
        <div className="flex items-start gap-3">
          <SportBadge sport={s.sport} race={s.race} size={big ? 52 : 44} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`font-display font-bold uppercase leading-none ${big ? "text-3xl" : "text-2xl"}`}>{s.t}</h3>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATE[st].cls}`}>{STATE[st].t}</span>
            </div>
            <div className="mt-1 text-mute">{s.h}{s.mid ? " · bonus on Lean" : ""}</div>
          </div>
        </div>

        {w && <div className="mt-3 flex items-center gap-2 rounded-2xl bg-card2 px-3 py-2 text-sm"><Check size={16} className="text-ok" /><span className="font-semibold">You:</span> {summary(w)}{w.notes && <span className="truncate text-mute">· “{w.notes}”</span>}</div>}

        <div className="mt-3 flex flex-wrap gap-2">
          {others.map((p) => <Partner key={p} p={p} date={date} s={s} />)}
        </div>

        <button onClick={() => setOpen(!open)} className="mt-3 flex min-h-10 items-center gap-1 font-semibold text-sun" aria-expanded={open}>
          {open ? "Hide" : "Show"} the workout <ChevronDown size={18} className={`transition ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div className="rise mt-1 space-y-2.5">
            {s.items.map(([a, b], i) => (
              <div key={i} className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: `var(--${s.sport})` }} /><div><div className="font-semibold">{a}</div><div className="text-mute">{b}</div></div></div>
            ))}
            {s.minimum && <div className="rounded-2xl border border-dashed border-line p-3 text-sm"><b>Short on time?</b> <span className="text-mute">Minimum: {s.minimum} It still counts.</span></div>}
          </div>
        )}

        {canLog && (
          <button onClick={() => onLog({ date, session: s, existing: w })} className={`mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl font-display text-xl font-bold uppercase tracking-wide ${w ? "border border-line text-ink" : "sun-grad text-white shadow-lg shadow-sun/20"}`}>
            {w ? <><Pencil size={18} /> Edit log</> : <><Plus size={20} /> Log it</>}
          </button>
        )}
      </div>
    </div>
  );
}
function Partner({ p, date, s }: { p: Person; date: string; s: Session }) {
  const { data } = useStore();
  const w = logFor(data, p, date, s.sid), st = sessionState(data, p, date, s);
  return (
    <span className="flex items-center gap-2 rounded-full bg-card2 py-1 pl-1 pr-3 text-sm">
      <Avatar p={p} size={24} /><span className="font-semibold">{p}</span>
      <span className={w ? (w.status === "done" ? "text-ok" : "text-mute") : "text-mute"}>{w ? summary(w) : STATE[st].t}</span>
    </span>
  );
}
