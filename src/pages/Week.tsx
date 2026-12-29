import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, dur, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, required, LIGHT, START, RACE, WEEKS, weekMinutes, type Sport } from "../lib/plan";
import { dist, levelOf, sessionState, STATES, weekSummary, weekWords, type SessState } from "../lib/stats";
import { go } from "../lib/router";
import { Label, PageHead, Section, SportIcon, btnQuiet, navBtn } from "../components/ui";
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
  return (
    <>
      <PageHead
        label={<>{fmt(monday, { day: "numeric", month: "short" })} – {fmt(addDays(monday, 6), { day: "numeric", month: "short" })}{w ? ` · ${phase(w).n}${LIGHT.has(w) ? " · lighter week" : ""} · about ${dur(weekMinutes(w))}` : ""}</>}
        title={w ? `Week ${w} of ${WEEKS}` : monday < START ? "Before the plan" : "After the race"}
        prev={<button disabled={monday <= START} onClick={() => nav(-1)} className={navBtn} aria-label="Previous week"><ArrowLeft size={18} /></button>}
        next={<button disabled={addDays(monday, 7) > RACE} onClick={() => nav(1)} className={navBtn} aria-label="Next week"><ArrowRight size={18} /></button>}>
        {x.flex && <p className="mt-1 text-[14px] text-ink2">Holiday week: the minimum version counts.</p>}
        {mondayOf(t) !== monday && <button onClick={() => go("week")} className={`${btnQuiet} mx-auto`}>Back to this week</button>}
      </PageHead>

      {/* Two people, side by side, mirrored about the centre line. */}
      <div className="mt-6 grid gap-8 text-center sm:grid-cols-2 sm:gap-10 md:mt-10">
        {people.map((p) => {
          const sum = weekSummary(data, p, monday);
          const ws = data.workouts.filter((o) => o.person === p && o.date >= days[0] && o.date <= days[6] && o.status !== "skipped");
          const total = (s: Sport) => ws.filter((o) => o.sport === s).reduce((a, o) => a + Number(o.distance_m ?? 0), 0);
          return (
            <div key={p}>
              <Label className="!text-ink">{p === me ? "You" : p}</Label>
              <div className="mt-1 font-semibold tab">{weekWords(sum)}</div>
              <div className="mt-2.5"><SmallBand sums={[sum]} label={`${p}: ${weekWords(sum)}`} /></div>
              <div className="mt-2.5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[14px] text-ink2 tab">
                {(["swim", "bike", "run"] as Sport[]).filter((s) => total(s) > 0).map((s) => <span key={s} className="flex items-center gap-1.5"><SportIcon sport={s} size={16} />{dist(s, total(s))}</span>)}
                {sum.open > 0 && <span>{sum.open} still open</span>}{sum.bonus && <span>plus the bonus run</span>}
              </div>
            </div>
          );
        })}
      </div>

      <Section title="Timetable" right={<div className="flex gap-2">{people.map((p) => <Label key={p} className="w-14 text-center !text-[11px] !tracking-[.04em]">{p === me ? "You" : p}</Label>)}</div>}>
        {days.map((d) => {
          const dd = day(d, me), isT = d === t;
          const rows = dd.ss.length ? dd.ss : [null];
          return rows.map((s, k) => (
            <button key={d + k} onClick={() => go("today", { d })} className="hair grid w-full grid-cols-[44px_1fr_auto] items-center gap-3 py-3 text-left first:border-t-0 hover:bg-sheet">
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
                  return <span key={p} className={`w-14 text-center text-[18px] ${st === "done" || st === "partial" || st === "todo" ? "text-ink" : "text-ink2"}`}>{STATES[st].mark}<span className="sr-only">{p}: {STATES[st].label || "nothing planned"}</span></span>;
                })}
              </div>
            </button>
          ));
        })}
        <p className="hair pt-3 text-center text-[13px] text-ink2">{KEY.map((k) => `${STATES[k].mark} ${STATES[k].label.toLowerCase()}`).join("  ·  ")}</p>
      </Section>

      <Section title="The season">
        <Profile week={w} />
        {w > 0 && <p className="mx-auto mt-5 max-w-[52ch] text-center text-[15px] text-ink2"><b className="font-semibold text-ink">{phase(w).n}, weeks {phase(w).a} to {phase(w).b}.</b> {phase(w).f}</p>}
      </Section>
    </>
  );
}
