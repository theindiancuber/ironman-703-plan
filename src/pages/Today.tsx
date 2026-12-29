import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, WEEKS, LIGHT } from "../lib/plan";
import { daysToRace, logFor, sessionState, STATES, weekSummary } from "../lib/stats";
import { go } from "../lib/router";
import { SessionDetails, SessionHero, figures } from "../components/SessionCard";
import { CheckinCard } from "../components/CheckinCard";
import { WeekBand } from "../components/Band";
import { Label, More, btnQuiet, navBtn } from "../components/ui";
import { PEOPLE } from "../lib/types";
import type { LogTarget } from "../components/LogSheet";

/** Three things first: your progress, what is due, and the button to log it. Everything else waits below. */
export function Today({ date, onLog }: { date: string; onLog: (t: LogTarget) => void }) {
  const { me, data } = useStore();
  const x = day(date, me), t = today(), isT = date === t, monday = mondayOf(date);
  const sum = weekSummary(data, me, monday), left = daysToRace();
  const when = fmt(date, { weekday: "long", day: "numeric", month: "long" });
  const checked = data.checkins.some((c) => c.person === me && c.date === date && c.sleep != null && c.energy != null && c.soreness != null && c.mood != null);
  const mates = PEOPLE.filter((p) => p !== me);
  return (
    <>
      <h1 className="sr-only">{isT ? "Today" : when}</h1>

      {/* The first screen. Sized to the window, so the progress and the session sit in the middle with room around them. */}
      <div className="flex min-h-[calc(100dvh-11rem)] flex-col justify-center gap-14 py-10 md:min-h-[calc(100dvh-9rem)] md:gap-20 md:py-14">
        {sum.total > 0 && <section aria-label="This week"><WeekBand sum={sum} sub={sum.holiday ? "holiday week, anything counts" : sum.open ? `${sum.open} still open` : undefined} /></section>}

        <section aria-label={isT ? "Due today" : when}>
          {!isT && <Label className="mb-4 text-center">{when}</Label>}
          <div className="space-y-16">{x.ss.map((s) => <SessionHero key={s.sid} date={date} s={s} onLog={onLog} />)}</div>
          {x.pre && <Rest title="Not started yet" text="The plan starts Monday, December 14." />}
          {x.post && <Rest title="Season complete" text="70.3 finishers. Both of you." />}
          {!x.pre && !x.post && x.ss.length === 0 && <Rest title="Rest day" text={x.free || "Recovery is training too. Sleep, eat well, stretch."} />}
          {!isT && <div className="mt-4 text-center"><button onClick={() => go("today")} className={`${btnQuiet} mx-auto !no-underline`}>Back to today</button></div>}
        </section>
      </div>

      {/* Below the first screen: there when wanted, out of the way when not. */}
      <div className="mx-auto max-w-[520px] border-t border-rule">
        {x.ss.map((s) => <More key={s.sid} row label={x.ss.length > 1 ? `Full session: ${s.t}` : "Full session"} hint={x.flex ? "the minimum version counts" : undefined}><SessionDetails date={date} s={s} /></More>)}
        {isT && <More row label="Check-in" hint={checked ? "saved for today" : "ten seconds"}><CheckinCard date={date} /></More>}
        {x.ss.length > 0 && mates.map((p) => {
          const s = day(date, p).ss[0]; if (!s) return null;
          const w = logFor(data, p, date, s.sid), st = sessionState(data, p, date, s);
          if (st === "none") return null;
          return <div key={p} className="hair flex min-h-12 items-center justify-between gap-4 py-2"><span className="font-medium">{p}</span><span className="text-right text-[14px] text-ink2">{w ? (w.status === "skipped" ? "Skipped this one" : `${STATES[w.status].label} · ${figures(w)}`) : STATES[st].label}</span></div>;
        })}
        <div className="hair py-2">
          {/* On a phone the seven days need the full width; the arrows join them from tablet up. */}
          <div className="items-center gap-1 sm:grid sm:grid-cols-[44px_1fr_44px]">
            <button onClick={() => go("today", { d: addDays(date, -1) })} className={`${navBtn} max-sm:hidden`} aria-label="Previous day"><ArrowLeft size={18} /></button>
            <DayMarks monday={monday} date={date} />
            <button onClick={() => go("today", { d: addDays(date, 1) })} className={`${navBtn} max-sm:hidden`} aria-label="Next day"><ArrowRight size={18} /></button>
          </div>
        </div>
        {date <= t && <button onClick={() => onLog({ date })} className="hair flex min-h-12 w-full items-center justify-between py-2 text-left font-medium hover:bg-sheet"><span>Log an extra workout</span><span className="text-ink2" aria-hidden>+</span></button>}
        <Label className="hair pt-5 text-center">{x.w ? `Week ${x.w} of ${WEEKS} · ${phase(x.w).n}${LIGHT.has(x.w) ? " · lighter week" : ""}` : x.pre ? "Before the plan" : "After the race"} · {left === 0 ? "race day is here" : `${left} ${left === 1 ? "day" : "days"} to go`}</Label>
      </div>
    </>
  );
}

/** The week, one mark per day. A tap goes to that day. */
function DayMarks({ monday, date }: { monday: string; date: string }) {
  const { data, me } = useStore();
  return (
    <div className="grid grid-cols-7">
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
  return <div className="text-center"><h2 className="cond text-[44px] md:text-[68px]">{title}</h2><p className="mx-auto mt-4 max-w-md text-ink2">{text}</p></div>;
}
