import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, LIGHT, START, WEEKS, type Sport } from "../lib/plan";
import { completion, sessionState, km } from "../lib/stats";
import { go } from "../lib/router";
import { Dot, Label, Section, btnQuiet } from "../components/ui";
import { Profile } from "../components/Profile";
import { PEOPLE } from "../lib/types";
import { GLYPH, STATE } from "../components/SessionCard";

export function Week({ monday }: { monday: string }) {
  const { data, me } = useStore();
  const x = day(monday), w = x.w, t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const nav = (n: number) => go("week", { m: addDays(monday, 7 * n) });
  const btn = "grid size-11 place-items-center rounded-full border border-rule hover:border-ink disabled:opacity-30";
  return (
    <>
      <header className="pt-6 md:pt-12">
        <div className="flex items-center justify-between gap-3">
          <Label>{fmt(monday, { day: "numeric", month: "short" })} – {fmt(addDays(monday, 6), { day: "numeric", month: "short" })}{w ? ` · ${phase(w).n}${LIGHT.has(w) ? " · lighter" : ""}` : ""}</Label>
          <div className="flex gap-2"><button disabled={monday <= START} onClick={() => nav(-1)} className={btn} aria-label="Previous week"><ArrowLeft size={16} /></button><button disabled={w >= WEEKS} onClick={() => nav(1)} className={btn} aria-label="Next week"><ArrowRight size={16} /></button></div>
        </div>
        <h1 className="serif mt-3 text-[64px] md:text-[88px]">Week {w || "–"}<span className="text-ink3"> of {WEEKS}.</span></h1>
        {mondayOf(t) !== monday && <button onClick={() => go("week")} className={btnQuiet}>Back to this week</button>}
        <div className="mt-6"><Profile compact /></div>
      </header>

      <Section title="Scoreboard">
        <div className="grid gap-x-10 sm:grid-cols-2">
          {people.map((p) => {
            const c = completion(data, p, days[0], days[6]);
            const ws = data.workouts.filter((o) => o.person === p && o.date >= days[0] && o.date <= days[6] && o.status !== "skipped");
            const sum = (s: Sport) => ws.filter((o) => o.sport === s).reduce((a, o) => a + Number(o.distance_m ?? 0), 0);
            return (
              <div key={p} className="hair py-4 first:border-t-0 sm:border-t-0">
                <div className="flex items-baseline justify-between"><span className="font-medium">{p === me ? "You" : p}</span><Label>{c.done} of {c.plan || 0} sessions</Label></div>
                <div className="num -ml-[0.05em] mt-2 text-[72px]">{c.pct ?? 0}<span className="text-[40px]">%</span></div>
                <div className="mt-3 grid grid-cols-3 text-[13px] tab">
                  {(["swim", "bike", "run"] as Sport[]).map((s) => <div key={s} className="flex items-center gap-1.5"><Dot sport={s} size={6} />{s === "swim" ? `${Math.round(sum(s))} m` : `${km(sum(s))} km`}</div>)}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Timetable" right={<div className="flex gap-4">{people.map((p) => <Label key={p} className="w-14 text-center">{p === me ? "You" : p}</Label>)}</div>}>
        {days.map((d) => {
          const dd = day(d, me), isT = d === t, s = dd.ss[0];
          return (
            <button key={d} onClick={() => go("today", { d })} className={`hair grid w-full grid-cols-[56px_1fr_auto] items-center gap-3 py-3 text-left hover:bg-sheet ${isT ? "relative" : ""}`}>
              {isT && <span className="absolute -left-3 top-3 bottom-3 w-[2px] bg-signal md:-left-5" />}
              <div><Label className={isT ? "!text-signal" : ""}>{fmt(d, { weekday: "short" })}</Label><div className="num text-[34px]">{fmt(d, { day: "numeric" })}</div></div>
              <div className="min-w-0">
                {s ? <><div className="flex items-center gap-2"><Dot sport={s.sport} /><span className="truncate font-serif text-[24px] leading-tight">{s.t}</span></div><div className="text-[12px] text-ink2">{s.h}</div></>
                   : <span className="font-serif text-[24px] italic text-ink3">{dd.free ? dd.free.split(":")[0] : "Rest"}</span>}
              </div>
              <div className="flex gap-4">
                {people.map((p) => {
                  const sp = day(d, p).ss.find((o) => o.sid === s?.sid) ?? day(d, p).ss[0];
                  if (!sp || sp.race) return <span key={p} className="w-14" />;
                  const st = sessionState(data, p, d, sp);
                  const col = st === "done" ? "var(--good)" : st === "missed" ? "var(--run)" : st === "partial" ? "var(--ink)" : "var(--ink3)";
                  return <span key={p} title={`${p}: ${STATE[st]}`} className="w-14 text-center text-lg" style={{ color: col }}>{GLYPH[st]}</span>;
                })}
              </div>
            </button>
          );
        })}
        <p className="hair pt-3 text-[11px] uppercase tracking-wider text-ink3">✓ done · ½ part · × missed · – skipped · ○ to do</p>
      </Section>
    </>
  );
}
