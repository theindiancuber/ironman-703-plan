import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, WEEKS, LIGHT } from "../lib/plan";
import { daysToRace, mine, sessionState, STATES, weekSummary } from "../lib/stats";
import { go } from "../lib/router";
import { SessionDetails, SessionHero } from "../components/SessionCard";
import { CheckinCard } from "../components/CheckinCard";
import { Device } from "../components/Band";
import { Led } from "../components/Led";
import { Label, More, btnQuiet, navBtn } from "../components/ui";
import { PEOPLE, type Person } from "../lib/types";
import { SPORT } from "../lib/fun";
import type { LogTarget } from "../components/LogSheet";

/** First screen: the two of you on the band, the movement that is due, and one button. Everything else waits below. */
export function Today({ date, onLog }: { date: string; onLog: (t: LogTarget) => void }) {
  const { me, data } = useStore();
  const x = day(date, me), t = today(), isT = date === t, monday = mondayOf(date);
  const left = daysToRace(), when = fmt(date, { weekday: "long", day: "numeric", month: "long" });
  const checked = data.checkins.some((c) => c.person === me && c.date === date && c.sleep != null && c.energy != null && c.soreness != null && c.mood != null);
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  // What each of you did on this day, in a word: the nudge that keeps you both honest.
  const note = (p: Person) => { const w = mine(data, p).filter((o) => o.date === date && o.status !== "skipped").pop(); return w ? `${SPORT[w.sport].verb.toLowerCase()} ${isT ? "today" : "that day"}` : undefined; };
  const rows = people.map((p) => ({ name: p === me ? "You" : p, note: note(p), sum: weekSummary(data, p, monday) }));
  return (
    <>
      <h1 className="sr-only">{isT ? "Today" : when}</h1>

      {/* Sized to the window, so the band and the movement sit in the middle with room around them. */}
      <div className="hero">
        {rows[0].sum.total > 0 && <Device rows={rows} hero />}

        <section aria-label={isT ? "Due today" : when}>
          {!isT && <Label className="mb-4 text-center">{when}</Label>}
          <div className="space-y-16">{x.ss.map((s) => <SessionHero key={s.sid} date={date} s={s} onLog={onLog} />)}</div>
          {x.pre && <Rest title="Soon" text="The plan starts Monday, December 14." />}
          {x.post && <Rest title="Done" text="70.3 finishers. Both of you." />}
          {!x.pre && !x.post && x.ss.length === 0 && <Rest title="Rest" text={x.free || "Nothing due. Sleep, eat well, stretch."} />}
          {!isT && <div className="mt-4 text-center"><button onClick={() => go("today")} className={`${btnQuiet} mx-auto !no-underline`}>Back to today</button></div>}
        </section>
      </div>

      {/* Below the first screen: the plan and the rest, for when you go looking. */}
      <div className="mx-auto max-w-[520px] border-t border-rule">
        {x.ss.map((s) => <More key={s.sid} row label={x.ss.length > 1 ? `The plan: ${s.t}` : "The plan for this one"} hint={x.flex ? "holiday week, the minimum counts" : undefined}><SessionDetails date={date} s={s} /></More>)}
        {isT && <More row label="Check-in" hint={checked ? "saved for today" : "ten seconds"}><CheckinCard date={date} /></More>}
        <div className="hair py-2">
          {/* On a phone the seven days need the full width; the arrows join them from tablet up. */}
          <div className="items-center gap-1 sm:grid sm:grid-cols-[44px_1fr_44px]">
            <button onClick={() => go("today", { d: addDays(date, -1) })} className={`${navBtn} max-sm:hidden`} aria-label="Previous day"><ArrowLeft size={18} /></button>
            <DayMarks monday={monday} date={date} />
            <button onClick={() => go("today", { d: addDays(date, 1) })} className={`${navBtn} max-sm:hidden`} aria-label="Next day"><ArrowRight size={18} /></button>
          </div>
        </div>
        {date <= t && <button onClick={() => onLog({ date })} className="hair flex min-h-12 w-full items-center justify-between py-2 text-left font-medium hover:bg-sheet"><span>Did something else?</span><span className="text-ink2" aria-hidden>+</span></button>}
        <Label className="hair pt-5 text-center">{x.w ? `Week ${x.w} of ${WEEKS} · ${phase(x.w).n}${LIGHT.has(x.w) ? " · lighter week" : ""}` : x.pre ? "Before the plan" : "After the race"} · {left === 0 ? "race day is here" : `${left} ${left === 1 ? "day" : "days"} to go`}</Label>
      </div>
    </>
  );
}

/** The week, one light per day. A tap goes to that day. */
function DayMarks({ monday, date }: { monday: string; date: string }) {
  const { data, me } = useStore();
  return (
    <div className="grid grid-cols-7">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i), s = day(d, me).ss[0], st = s ? sessionState(data, me, d, s) : "none";
        const name = fmt(d, { weekday: "long" });
        return (
          <button key={d} onClick={() => go("today", { d })} aria-current={d === date ? "date" : undefined} aria-label={`${name}: ${s ? `${s.t}, ${STATES[st].label || "info"}` : "rest day"}`}
            className={`flex min-h-12 flex-col items-center justify-center gap-1.5 rounded-xl text-[11px] font-semibold tracking-wider hover:bg-sheet ${d === date ? "text-ink" : "text-ink2"}`}>
            <Led state={st} />
            <span className={d === date ? "border-b-2 border-ink" : "border-b-2 border-transparent"}>{name[0]}</span>
          </button>
        );
      })}
    </div>
  );
}
function Rest({ title, text }: { title: string; text: string }) {
  return <div className="text-center"><h2 className="disp hero-word">{title}</h2><p className="mx-auto mt-4 max-w-md text-ink2">{text}</p></div>;
}
