import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today } from "../lib/dates";
import { day, phase, WEEKS, LIGHT } from "../lib/plan";
import { completion, daysToRace, levelOf } from "../lib/stats";
import { go } from "../lib/router";
import { SessionBlock } from "../components/SessionCard";
import { CheckinCard } from "../components/CheckinCard";
import { Profile } from "../components/Profile";
import { Label, Section, btnQuiet } from "../components/ui";
import { PEOPLE } from "../lib/types";
import type { LogTarget } from "../components/LogSheet";

export function Today({ date, onLog }: { date: string; onLog: (t: LogTarget) => void }) {
  const { me } = useStore();
  const x = day(date, me), t = today(), isT = date === t;
  const nav = "grid size-11 place-items-center rounded-full border border-rule hover:border-ink";
  return (
    <>
      <Masthead />
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-14">
        <Section title={isT ? `Today · ${fmt(date, { weekday: "long", day: "numeric", month: "long" })}` : fmt(date, { weekday: "long", day: "numeric", month: "long" })}
          right={<div className="flex gap-2"><button onClick={() => go("today", { d: addDays(date, -1) })} className={nav} aria-label="Previous day"><ArrowLeft size={16} /></button><button onClick={() => go("today", { d: addDays(date, 1) })} className={nav} aria-label="Next day"><ArrowRight size={16} /></button></div>}>
          {!isT && <button onClick={() => go("today")} className={`${btnQuiet} -mt-2 mb-4`}>Back to today</button>}
          {x.flex && <p className="mb-6 font-serif text-xl italic text-ink2">Holiday week. The minimum version counts, and nothing is a fail.</p>}
          {x.pre && <Rest title="Not started yet." text="The plan starts Monday, December 14." />}
          {x.post && <Rest title="Season complete." text="70.3 finishers. Both of you." />}
          {!x.pre && !x.post && x.ss.length === 0 && <Rest title="Rest day." text={x.free || "Recovery is training too. Sleep, eat well, stretch."} />}
          <div className="space-y-14">{x.ss.map((s) => <SessionBlock key={s.sid} date={date} s={s} onLog={onLog} />)}</div>
          {date <= t && <button onClick={() => onLog({ date })} className={`${btnQuiet} mt-8`}>+ Log an extra workout</button>}
        </Section>
        <aside>
          {isT && <Section title="Check-in"><CheckinCard date={date} /></Section>}
          <ThisWeek />
          {x.w > 0 && <Section title={`${phase(x.w).n} phase`}><p className="font-serif text-2xl leading-snug">{phase(x.w).f}</p></Section>}
        </aside>
      </div>
    </>
  );
}

function Masthead() {
  const t = today(), x = day(t), w = x.w || (x.pre ? 0 : WEEKS);
  return (
    <header className="pt-6 md:pt-12">
      <div className="flex items-baseline justify-between gap-4">
        <Label>Week {w} of {WEEKS} · {w ? phase(w).n : "–"}{LIGHT.has(w) ? " · lighter" : ""}</Label>
        <Label className="hidden sm:block">Ghost Lake · Cochrane · 25.07.27</Label>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-1">
        <div className="num -ml-[0.05em] text-[132px] md:text-[200px]">{daysToRace()}</div>
        <p className="serif pb-2 text-[34px] md:pb-5 md:text-[52px]">days until<br />Cochrane.</p>
      </div>
      <div className="mt-8"><Profile /></div>
    </header>
  );
}
function Rest({ title, text }: { title: string; text: string }) {
  return <div className="py-6"><h2 className="serif text-[56px]">{title}</h2><p className="mt-2 max-w-md text-ink2">{text}</p></div>;
}
function ThisWeek() {
  const { data, me } = useStore();
  const m = mondayOf(today());
  return (
    <Section title="This week" right={<button onClick={() => go("week")} className="label hover:!text-ink">Open →</button>}>
      {[...PEOPLE].sort((a) => (a === me ? -1 : 1)).map((p) => {
        const c = completion(data, p, m, addDays(m, 6));
        return (
          <div key={p} className="hair py-3 first:border-t-0">
            <div className="flex items-baseline justify-between"><span className="font-medium">{p === me ? "You" : p}</span><span className="text-[13px] tab">{c.done}/{c.plan || 0} <span className="text-ink3">· {levelOf(data, p)}</span></span></div>
            <div className="mt-2 h-[3px] bg-rule"><div className="h-full" style={{ width: `${c.pct ?? 0}%`, background: p === me ? "var(--signal)" : "var(--ink)" }} /></div>
          </div>
        );
      })}
    </Section>
  );
}
