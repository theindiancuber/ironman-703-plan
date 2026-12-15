import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, LIGHT, START, WEEKS, type Sport } from "../lib/plan";
import { completion, sessionState, km } from "../lib/stats";
import { go } from "../lib/router";
import { Avatar, Card, Ring, SportIcon } from "../components/ui";
import { PEOPLE, type Person } from "../lib/types";
import { STATE } from "../components/SessionCard";
import { SPORT } from "../lib/fun";

export function Week({ monday }: { monday: string }) {
  const { data, me } = useStore();
  const x = day(monday), w = x.w, t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const nav = (n: number) => go("week", { m: addDays(monday, 7 * n) });
  return (
    <>
      <div className="mt-6 flex items-center gap-2 md:mt-10">
        <button disabled={monday <= START} onClick={() => nav(-1)} className="grid size-11 place-items-center rounded-full border border-line bg-card disabled:opacity-30" aria-label="Previous week"><ChevronLeft /></button>
        <div className="flex-1 text-center">
          <h1 className="font-display text-4xl font-extrabold uppercase leading-none">Week {w || "–"}<span className="text-mute"> / {WEEKS}</span></h1>
          <div className="text-sm text-mute">{fmt(monday, { month: "short", day: "numeric" })} – {fmt(addDays(monday, 6), { month: "short", day: "numeric" })}{w ? ` · ${phase(w).n}${LIGHT.has(w) ? " · lighter week" : ""}` : ""}</div>
        </div>
        <button disabled={w >= WEEKS} onClick={() => nav(1)} className="grid size-11 place-items-center rounded-full border border-line bg-card disabled:opacity-30" aria-label="Next week"><ChevronRight /></button>
      </div>
      {mondayOf(t) !== monday && <button onClick={() => go("week")} className="mx-auto mt-1 block min-h-9 text-sm font-semibold text-sun">This week</button>}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">{people.map((p) => <PersonWeek key={p} p={p} days={days} />)}</div>

      <div className="mt-5 overflow-hidden rounded-3xl border border-line bg-card">
        {days.map((d) => {
          const dd = day(d), isT = d === t;
          return (
            <button key={d} onClick={() => go("today", { d })} className={`flex w-full items-center gap-3 border-t border-line p-3 text-left first:border-t-0 md:p-4 ${isT ? "bg-sun/10" : "hover:bg-card2/40"}`}>
              <div className="w-12 shrink-0 text-center">
                <div className={`text-xs font-bold uppercase ${isT ? "text-sun" : "text-mute"}`}>{fmt(d, { weekday: "short" })}</div>
                <div className="font-display text-3xl font-bold leading-none">{fmt(d, { day: "numeric" })}</div>
              </div>
              <div className="min-w-0 flex-1">
                {dd.ss.length === 0 ? <div className="text-mute">{dd.free ? dd.free.split(":")[0] : "Rest day"}</div> : dd.ss.map((s) => (
                  <div key={s.sid} className="flex items-center gap-2"><span style={{ color: `var(--${s.sport})` }}><SportIcon sport={s.sport} race={s.race} size={18} /></span><span className="truncate font-semibold">{s.t}</span><span className="hidden shrink-0 text-sm text-mute sm:inline">· {s.h}</span></div>
                ))}
              </div>
              <div className="flex shrink-0 gap-1.5">
                {people.map((p) => {
                  const s = dd.ss[0]; if (!s || s.race) return null;
                  const st = sessionState(data, p, d, s);
                  return <span key={p} className="flex flex-col items-center gap-0.5" title={`${p}: ${STATE[st].t}`}><Dot st={st} /><span className="text-[10px] text-mute">{p[0]}</span></span>;
                })}
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}
function Dot({ st }: { st: keyof typeof STATE }) {
  const bg = st === "done" ? "var(--ok)" : st === "partial" ? "var(--sun2)" : st === "missed" ? "var(--bad)" : "transparent";
  return <span className="grid size-6 place-items-center rounded-lg text-[11px] font-bold text-white" style={{ background: bg, boxShadow: bg === "transparent" ? "inset 0 0 0 1.5px var(--line)" : undefined }}>{st === "done" ? "✓" : st === "partial" ? "½" : st === "missed" ? "✕" : st === "skipped" ? "–" : ""}</span>;
}
function PersonWeek({ p, days }: { p: Person; days: string[] }) {
  const { data, me } = useStore();
  const c = completion(data, p, days[0], days[6]);
  const sports: Sport[] = ["swim", "bike", "run"];
  const ws = data.workouts.filter((w) => w.person === p && w.date >= days[0] && w.date <= days[6] && w.status !== "skipped");
  return (
    <Card className="flex items-center gap-4">
      <Ring pct={c.pct ?? 0} size={84} stroke={8} color={p === "Parth" ? "var(--sun)" : "var(--swim)"}>
        <div className="text-center"><div className="font-display text-2xl font-bold leading-none">{c.pct ?? "–"}{c.pct != null && "%"}</div></div>
      </Ring>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2"><Avatar p={p} size={24} /><b>{p === me ? "You" : p}</b><span className="text-sm text-mute">{c.plan ? `${c.done}/${c.plan}` : c.done} sessions</span></div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {sports.map((s) => {
            const m = ws.filter((w) => w.sport === s).reduce((a, w) => a + Number(w.distance_m ?? 0), 0);
            return <div key={s} className="rounded-xl bg-card2 px-2 py-1.5 text-center"><div className="text-[11px] font-bold uppercase" style={{ color: SPORT[s].color }}>{SPORT[s].label}</div><div className="font-display text-lg font-bold leading-tight">{s === "swim" ? `${Math.round(m)} m` : `${km(m)} km`}</div></div>;
          })}
        </div>
      </div>
    </Card>
  );
}
