import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, dur, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, required, LIGHT, START, RACE, WEEKS, weekMinutes, type Sport } from "../lib/plan";
import { dist, levelOf, sessionState, STATES, weekSummary, weekWords, type SessState } from "../lib/stats";
import { go } from "../lib/router";
import { Label, Section, SportIcon, btnQuiet } from "../components/ui";
import { Profile } from "../components/Profile";
import { SmallBand } from "../components/Band";
import { PEOPLE } from "../lib/types";

const KEY: SessState[] = ["done", "partial", "todo", "open", "skipped", "missed", "bonus", "upcoming"];
export function Week({ monday }: { monday: string }) {
  const { data, me } = useStore();
  const x = day(monday), w = x.w, t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const nav = (n: number) => go("week", { m: addDays(monday, 7 * n) });
  const btn = "grid size-11 place-items-center rounded-full border border-ink2 hover:border-ink disabled:opacity-30";
  return (
    <>
      <header className="pt-5 md:pt-10">
        <div className="flex items-center justify-between gap-3">
          <Label>{fmt(monday, { day: "numeric", month: "short" })} – {fmt(addDays(monday, 6), { day: "numeric", month: "short" })}{w ? ` · ${phase(w).n}${LIGHT.has(w) ? " · lighter week" : ""}` : ""}</Label>
          <div className="flex gap-2"><button disabled={monday <= START} onClick={() => nav(-1)} className={btn} aria-label="Previous week"><ArrowLeft size={16} /></button><button disabled={addDays(monday, 7) > RACE} onClick={() => nav(1)} className={btn} aria-label="Next week"><ArrowRight size={16} /></button></div>
        </div>
        <h1 className="cond mt-2 text-[44px] md:text-[56px]">{w ? `Week ${w} of ${WEEKS}` : monday < START ? "Before the plan" : "After the race"}</h1>
        {w > 0 && <p className="text-[15px] text-ink2">About {dur(weekMinutes(w))} planned{x.flex ? ". Holiday week: the minimum version counts." : "."}</p>}
        {mondayOf(t) !== monday && <button onClick={() => go("week")} className={btnQuiet}>Back to this week</button>}
      </header>

      <Section title="Sessions done">
        <div className="grid gap-x-10 sm:grid-cols-2">
          {people.map((p) => {
            const sum = weekSummary(data, p, monday);
            const ws = data.workouts.filter((o) => o.person === p && o.date >= days[0] && o.date <= days[6] && o.status !== "skipped");
            const total = (s: Sport) => ws.filter((o) => o.sport === s).reduce((a, o) => a + Number(o.distance_m ?? 0), 0);
            return (
              <div key={p} className="py-3">
                <div className="flex items-baseline justify-between gap-3"><span className="font-semibold">{p === me ? "You" : p}</span><span className="text-[15px] tab">{weekWords(sum)}</span></div>
                <div className="mt-2"><SmallBand sums={[sum]} label={`${p}: ${weekWords(sum)}`} /></div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-ink2 tab">
                  {(["swim", "bike", "run"] as Sport[]).map((s) => <span key={s} className="flex items-center gap-1.5"><SportIcon sport={s} size={16} />{dist(s, total(s))}</span>)}
                  {sum.open > 0 && <span>{sum.open} still open</span>}{sum.bonus && <span>+ bonus run</span>}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Timetable" right={<div className="flex gap-2">{people.map((p) => <Label key={p} className="w-12 text-center !text-[11px]">{p === me ? "You" : p.slice(0, 5)}</Label>)}</div>}>
        {days.map((d) => {
          const dd = day(d, me), isT = d === t;
          const rows = dd.ss.length ? dd.ss : [null];
          return rows.map((s, k) => (
            <button key={d + k} onClick={() => go("today", { d })} className="hair grid w-full grid-cols-[44px_1fr_auto] items-center gap-3 py-2.5 text-left hover:bg-sheet">
              <div>{k === 0 && <><Label className={isT ? "!text-ink" : ""}>{fmt(d, { weekday: "short" })}</Label><div className={`num text-[28px] ${isT ? "underline decoration-2 underline-offset-4" : ""}`}>{fmt(d, { day: "numeric" })}</div></>}</div>
              <div className="min-w-0">
                {s ? <><div className="flex items-start gap-2"><span className="mt-0.5 text-ink2"><SportIcon sport={s.sport} size={18} /></span><span className="cond text-[22px] leading-tight">{s.t}</span></div>
                  <div className="text-[13px] text-ink2">{s.h}{s.sport === "swim" && s.min ? ` · about ${s.min} min` : ""}{s.mid && !required(s, levelOf(data, me)) ? " · bonus" : ""}{isT ? " · today" : ""}</div></>
                  : <span className="text-[17px] text-ink2">{dd.free ? dd.free.split(":")[0] : "Rest"}</span>}
              </div>
              <div className="flex gap-2">
                {people.map((p) => {
                  const sp = s && (day(d, p).ss.find((o) => o.sid === s.sid) ?? (k === 0 ? day(d, p).ss[0] : undefined));
                  const st: SessState = sp ? sessionState(data, p, d, sp) : "none";
                  return <span key={p} className={`w-12 text-center text-[18px] ${st === "done" || st === "partial" || st === "todo" ? "text-ink" : "text-ink2"}`}>{STATES[st].mark}<span className="sr-only">{p}: {STATES[st].label || "nothing planned"}</span></span>;
                })}
              </div>
            </button>
          ));
        })}
        <p className="hair pt-3 text-[13px] text-ink2">{KEY.map((k) => `${STATES[k].mark} ${STATES[k].label.toLowerCase()}`).join("  ·  ")}</p>
      </Section>

      <Section title="The season">
        <Profile week={w} />
        {w > 0 && <p className="mt-4 text-[15px] text-ink2"><b className="font-semibold text-ink">{phase(w).n}, weeks {phase(w).a} to {phase(w).b}.</b> {phase(w).f}</p>}
      </Section>
    </>
  );
}
