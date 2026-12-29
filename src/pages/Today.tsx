import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, WEEKS, LIGHT, LEVELS } from "../lib/plan";
import { daysToRace, levelOf, sessionState, STATES, weekSummary } from "../lib/stats";
import { go } from "../lib/router";
import { SessionBlock } from "../components/SessionCard";
import { CheckinCard } from "../components/CheckinCard";
import { WeekBand } from "../components/Band";
import { Label, Section, btnQuiet } from "../components/ui";
import type { LogTarget } from "../components/LogSheet";

export function Today({ date, onLog }: { date: string; onLog: (t: LogTarget) => void }) {
  const { me, data } = useStore();
  const x = day(date, me), t = today(), isT = date === t, monday = mondayOf(date);
  const sum = weekSummary(data, me, monday), lv = levelOf(data, me), left = daysToRace();
  const nav = "grid size-11 place-items-center rounded-full border border-ink2 hover:border-ink";
  const when = fmt(date, { weekday: "short", day: "numeric", month: "short" });
  return (
    <>
      <header className="pt-5 md:pt-10">
        <Label>{x.w ? `Week ${x.w} of ${WEEKS} · ${phase(x.w).n}${LIGHT.has(x.w) ? " · lighter week" : ""}` : x.pre ? "Before the plan" : "After the race"} · {left === 0 ? "race day is here" : `${left} ${left === 1 ? "day" : "days"} to go`}</Label>
        {sum.total > 0 && (
          <div className="mt-4">
            <WeekBand sum={sum} sub={`${sum.holiday ? "Holiday week · anything counts" : `${lv === "lean" ? "Lean" : "Middle"} plan · ${LEVELS[lv].n.replace(" a week", "")}`}${sum.open ? ` · ${sum.open} still open` : ""}`} />
            <DayMarks monday={monday} date={date} />
          </div>
        )}
      </header>

      <section className="hair mt-4 pt-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="label !text-ink">{isT ? `Today · ${when}` : when}</h1>
          <div className="flex gap-2"><button onClick={() => go("today", { d: addDays(date, -1) })} className={nav} aria-label="Previous day"><ArrowLeft size={16} /></button><button onClick={() => go("today", { d: addDays(date, 1) })} className={nav} aria-label="Next day"><ArrowRight size={16} /></button></div>
        </div>
        {!isT && <button onClick={() => go("today")} className={btnQuiet}>Back to today</button>}
        <div className="mt-3 space-y-12">{x.ss.map((s) => <SessionBlock key={s.sid} date={date} s={s} onLog={onLog} />)}</div>
        {x.pre && <Rest title="Not started yet" text="The plan starts Monday, December 14." />}
        {x.post && <Rest title="Season complete" text="70.3 finishers. Both of you." />}
        {!x.pre && !x.post && x.ss.length === 0 && <Rest title="Rest day" text={x.free || "Recovery is training too. Sleep, eat well, stretch."} />}
        {x.flex && <p className="mt-4 text-[15px] text-ink2">Holiday week. The minimum version counts, and nothing is a fail.</p>}
        {date <= t && <button onClick={() => onLog({ date })} className={`${btnQuiet} mt-4`}>+ Log an extra workout</button>}
      </section>

      {isT && <Section title="Check-in"><CheckinCard date={date} /></Section>}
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
            className={`flex min-h-11 flex-col items-center justify-center rounded-md text-[11px] font-semibold tracking-wider ${d === date ? "text-ink" : "text-ink2"}`}>
            <span className="h-[18px] text-[14px] leading-[18px] text-ink">{s ? STATES[st].mark : "·"}</span>
            <span className={d === date ? "border-b-2 border-ink" : "border-b-2 border-transparent"}>{name[0]}</span>
          </button>
        );
      })}
    </div>
  );
}
function Rest({ title, text }: { title: string; text: string }) {
  return <div className="py-2"><h2 className="cond text-[40px]">{title}</h2><p className="mt-2 max-w-md text-ink2">{text}</p></div>;
}
