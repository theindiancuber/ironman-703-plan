import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, WEEKS, LIGHT } from "../lib/plan";
import { daysToRace, levelOf, sessionState, STATES, weekSummary } from "../lib/stats";
import { go } from "../lib/router";
import { SessionBlock } from "../components/SessionCard";
import { CheckinCard } from "../components/CheckinCard";
import { WeekBand } from "../components/Band";
import { More, PageHead, btnQuiet, navBtn } from "../components/ui";
import type { LogTarget } from "../components/LogSheet";

export function Today({ date, onLog }: { date: string; onLog: (t: LogTarget) => void }) {
  const { me, data } = useStore();
  const x = day(date, me), t = today(), isT = date === t, monday = mondayOf(date);
  const sum = weekSummary(data, me, monday), lv = levelOf(data, me), left = daysToRace();
  const when = fmt(date, { weekday: "short", day: "numeric", month: "short" });
  const checked = data.checkins.some((c) => c.person === me && c.date === date && c.sleep != null && c.energy != null && c.soreness != null && c.mood != null);
  return (
    <>
      <PageHead
        label={<>{x.w ? `Week ${x.w} of ${WEEKS} · ${phase(x.w).n}${LIGHT.has(x.w) ? " · lighter week" : ""}` : x.pre ? "Before the plan" : "After the race"} · {left === 0 ? "race day is here" : `${left} ${left === 1 ? "day" : "days"} to go`}</>}
        title={isT ? "Today" : when}
        prev={<button onClick={() => go("today", { d: addDays(date, -1) })} className={navBtn} aria-label="Previous day"><ArrowLeft size={18} /></button>}
        next={<button onClick={() => go("today", { d: addDays(date, 1) })} className={navBtn} aria-label="Next day"><ArrowRight size={18} /></button>}>
        {!isT && <button onClick={() => go("today")} className={`${btnQuiet} mx-auto`}>Back to today</button>}
      </PageHead>

      {sum.total > 0 && (
        <section aria-label="This week" className="mx-auto mt-5 max-w-[520px] md:mt-8">
          <WeekBand sum={sum} sub={sum.holiday ? "holiday week, anything counts" : sum.open ? `${sum.open} still open` : `${lv === "lean" ? "Lean" : "Middle"} plan`} />
          <DayMarks monday={monday} date={date} />
        </section>
      )}

      <section aria-label="Session" className="mt-6 md:mt-12">
        <div className="space-y-14">{x.ss.map((s) => <SessionBlock key={s.sid} date={date} s={s} onLog={onLog} />)}</div>
        {x.pre && <Rest title="Not started yet" text="The plan starts Monday, December 14." />}
        {x.post && <Rest title="Season complete" text="70.3 finishers. Both of you." />}
        {!x.pre && !x.post && x.ss.length === 0 && <Rest title="Rest day" text={x.free || "Recovery is training too. Sleep, eat well, stretch."} />}
        {x.flex && <p className="mt-4 text-center text-[14px] text-ink2">Holiday week. The minimum version counts, and nothing is a fail.</p>}
      </section>

      <div className="hair mt-10 pt-3 text-center md:mt-14">
        {isT && <More label="Check-in" hint={checked ? "saved for today" : "ten seconds"}><div className="mx-auto max-w-md pt-2 text-left"><CheckinCard date={date} /></div></More>}
        {date <= t && <button onClick={() => onLog({ date })} className={`${btnQuiet} mx-auto !no-underline`}>Log an extra workout</button>}
      </div>
    </>
  );
}

/** The week under the band: one mark per day, and a tap goes to that day. */
function DayMarks({ monday, date }: { monday: string; date: string }) {
  const { data, me } = useStore();
  return (
    <div className="mt-1 grid grid-cols-7">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i), s = day(d, me).ss[0], st = s ? sessionState(data, me, d, s) : "none";
        const name = fmt(d, { weekday: "long" });
        return (
          <button key={d} onClick={() => go("today", { d })} aria-current={d === date ? "date" : undefined} aria-label={`${name}: ${s ? `${s.t}, ${STATES[st].label || "info"}` : "rest day"}`}
            className={`flex min-h-11 flex-col items-center justify-center rounded-md text-[11px] font-semibold tracking-wider hover:bg-sheet ${d === date ? "text-ink" : "text-ink2"}`}>
            <span className="h-[18px] text-[14px] leading-[18px] text-ink">{s ? STATES[st].mark : "·"}</span>
            <span className={d === date ? "border-b-2 border-ink" : "border-b-2 border-transparent"}>{name[0]}</span>
          </button>
        );
      })}
    </div>
  );
}
function Rest({ title, text }: { title: string; text: string }) {
  return <div className="py-2 text-center"><h2 className="cond text-[40px] md:text-[60px]">{title}</h2><p className="mx-auto mt-3 max-w-md text-ink2">{text}</p></div>;
}
