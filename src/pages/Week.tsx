import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, dur, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, required, LIGHT, START, RACE, weekMinutes } from "../lib/plan";
import { levelOf, sessionState, weekSummary, type SessState } from "../lib/stats";
import { go } from "../lib/router";
import { Label, More, PageHead, Section, SportIcon, btnQuiet, navBtn } from "../components/ui";
import { Profile } from "../components/Profile";
import { Device } from "../components/Band";
import { Led, LedKey } from "../components/Led";
import { moveOf } from "../components/SessionCard";
import { PEOPLE } from "../lib/types";

export function Week({ monday }: { monday: string }) {
  const { data, me } = useStore();
  const x = day(monday), w = x.w, t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const nav = (n: number) => go("week", { m: addDays(monday, 7 * n) });
  return (
    <>
      <PageHead
        label={<>{fmt(monday, { day: "numeric", month: "short" })} – {fmt(addDays(monday, 6), { day: "numeric", month: "short" })}{w ? ` · ${phase(w).n}${LIGHT.has(w) ? " · lighter week" : ""}` : ""}</>}
        title={w ? `Week ${w}` : monday < START ? "Soon" : "Done"}
        prev={<button disabled={monday <= START} onClick={() => nav(-1)} className={navBtn} aria-label="Previous week"><ArrowLeft size={18} /></button>}
        next={<button disabled={addDays(monday, 7) > RACE} onClick={() => nav(1)} className={navBtn} aria-label="Next week"><ArrowRight size={18} /></button>}>
        {x.flex && <p className="mt-1 text-[14px] text-ink2">Holiday week: anything counts.</p>}
        {mondayOf(t) !== monday && <button onClick={() => go("week")} className={`${btnQuiet} mx-auto !no-underline`}>Back to this week</button>}
      </PageHead>

      {w > 0 && <div className="mt-6 md:mt-10"><Device rows={people.map((p) => ({ name: p === me ? "You" : p, sum: weekSummary(data, p, monday) }))} /></div>}

      {/* The week as movements, with a light for each of you. Tap a day for the plan. */}
      <Section title="The week" right={<div className="flex gap-1">{people.map((p) => <Label key={p} className="w-14 text-center !text-[11px] !tracking-[.04em]">{p === me ? "You" : p}</Label>)}</div>}>
        {days.map((d) => {
          const dd = day(d, me), isT = d === t;
          const rows = dd.ss.length ? dd.ss : [null];
          return rows.map((s, k) => (
            <button key={d + k} onClick={() => go("today", { d })} className="hair grid min-h-14 w-full grid-cols-[64px_1fr_auto] items-center gap-3 py-2 text-left first:border-t-0 hover:bg-sheet">
              <div className={`whitespace-nowrap text-[13px] font-semibold uppercase tracking-wider ${isT ? "text-ink" : "text-ink2"}`}>{k === 0 && <>{fmt(d, { weekday: "short" })} <span className="tab">{fmt(d, { day: "numeric" })}</span></>}</div>
              <div className="flex min-w-0 items-center gap-2.5">
                {s ? <><span className="text-ink2"><SportIcon sport={s.sport} size={18} /></span><span className="min-w-0"><span className="font-semibold">{moveOf(s)}</span><span className="text-[14px] text-ink2"> · {s.min ? dur(s.min) : s.h}{s.mid && !required(s, levelOf(data, me)) ? " · bonus" : ""}{isT ? " · today" : ""}</span></span></>
                  : <span className="text-ink2">{dd.free ? dd.free.split(":")[0] : "Rest"}</span>}
              </div>
              <div className="flex gap-1">
                {people.map((p) => {
                  const sp = s && (day(d, p).ss.find((o) => o.sid === s.sid) ?? (k === 0 ? day(d, p).ss[0] : undefined));
                  const st: SessState = sp ? sessionState(data, p, d, sp) : "none";
                  return <span key={p} className="grid w-14 place-items-center"><Led state={st} who={p} /></span>;
                })}
              </div>
            </button>
          ));
        })}
        <div className="hair pt-4"><LedKey /></div>
      </Section>

      <div className="mt-10 border-t border-rule md:mt-14">
        <More row label="The season" hint={w ? `about ${dur(weekMinutes(w))} planned this week` : undefined}>
          <Profile week={w} />
          {w > 0 && <p className="mt-5 text-[15px] text-ink2"><b className="font-semibold text-ink">{phase(w).n}, weeks {phase(w).a} to {phase(w).b}.</b> {phase(w).f}</p>}
        </More>
      </div>
    </>
  );
}
