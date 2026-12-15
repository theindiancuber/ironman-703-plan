import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, fmt, mondayOf, today, diff } from "../lib/dates";
import { day, phase, PHASES, WEEKS, LIGHT, START, RACE } from "../lib/plan";
import { completion, daysToRace, streak, levelOf } from "../lib/stats";
import { go } from "../lib/router";
import { SessionCard } from "../components/SessionCard";
import { CheckinCard } from "../components/CheckinCard";
import { Avatar, Card, Ring } from "../components/ui";
import { PEOPLE } from "../lib/types";
import type { LogTarget } from "../components/LogSheet";

const QUOTES = [
  "You don't have to be fast. You just have to keep showing up.",
  "Every lap in the pool is a lap you won't fight on race day.",
  "The race is won in December, not July.",
  "Easy days easy. Hard days hard. Rest days actually rest.",
  "Two people, one finish line.",
  "Ghost Lake doesn't know how many laps you missed. It knows how many you did.",
];
const greet = () => { const h = new Date().getHours(); return h < 5 ? "Late night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

export function Today({ date, onLog }: { date: string; onLog: (t: LogTarget) => void }) {
  const x = day(date), t = today(), isT = date === t;
  return (
    <>
      <Hero />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section>
          <div className="flex items-center gap-2">
            <button onClick={() => go("today", { d: addDays(date, -1) })} className="grid size-11 place-items-center rounded-full border border-line bg-card" aria-label="Previous day"><ChevronLeft /></button>
            <div className="flex-1 text-center">
              <div className="font-display text-2xl font-bold uppercase leading-none">{isT ? "Today" : fmt(date, { weekday: "long" })}</div>
              <div className="text-sm text-mute">{fmt(date, { weekday: isT ? "long" : undefined, month: "long", day: "numeric" })}{x.w ? ` · Week ${x.w}` : ""}</div>
            </div>
            <button onClick={() => go("today", { d: addDays(date, 1) })} className="grid size-11 place-items-center rounded-full border border-line bg-card" aria-label="Next day"><ChevronRight /></button>
          </div>
          {!isT && <button onClick={() => go("today")} className="mx-auto mt-1 block min-h-9 text-sm font-semibold text-sun">Back to today</button>}
          {x.flex && <div className="mt-3 rounded-2xl border-l-4 border-sun2 bg-card p-3 text-sm">🎄 <b>Holiday week.</b> The minimum version counts and nothing is a fail.</div>}
          <div className="mt-4 space-y-4">
            {x.pre && <Rest title="Not started yet" text="The plan starts Monday, December 14." />}
            {x.post && <Rest title="Season complete 🏅" text="You did it. 70.3 finishers." />}
            {!x.pre && !x.post && x.ss.length === 0 && <Rest title="Rest day" text={x.free || "Recovery is training too. Sleep, eat well, stretch."} />}
            {x.ss.map((s) => <SessionCard key={s.sid} date={date} s={s} onLog={onLog} big />)}
            {date <= t && <button onClick={() => onLog({ date })} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line font-semibold text-mute hover:text-ink"><Plus size={18} /> Add an extra workout</button>}
          </div>
        </section>
        <aside className="space-y-4">
          {isT && <CheckinCard date={date} />}
          <TeamWeek />
          {x.w > 0 && <Card><div className="text-xs font-bold uppercase tracking-wider text-sun">{phase(x.w).n} phase · this block</div><p className="mt-1 text-mute">{phase(x.w).f}</p></Card>}
          <p className="px-2 text-center font-display text-lg italic text-mute">“{QUOTES[Math.abs(diff(START, t)) % QUOTES.length]}”</p>
        </aside>
      </div>
    </>
  );
}

function Hero() {
  const { me, data } = useStore();
  const t = today(), x = day(t), w = x.w || (x.pre ? 0 : WEEKS);
  const total = diff(START, RACE), done = Math.max(0, Math.min(total, diff(START, t)));
  const wk = completion(data, me, mondayOf(t), addDays(mondayOf(t), 6));
  return (
    <div className="hero-bg relative mt-4 overflow-hidden rounded-[2rem] p-5 text-white md:mt-8 md:p-8">
      <div className="text-sm font-semibold opacity-85">{greet()}, {me} 👋</div>
      <div className="mt-2 flex items-end justify-between gap-4">
        <div>
          <div className="font-display text-[5.5rem] font-extrabold leading-[.8] tracking-tight md:text-[8rem]">{daysToRace()}</div>
          <div className="mt-2 font-display text-xl font-semibold uppercase tracking-wide opacity-90">days to IRONMAN 70.3 Calgary</div>
        </div>
        <div className="flex flex-col items-end gap-2 text-right">
          <span className="whitespace-nowrap rounded-full bg-white/15 px-3 py-1 text-sm font-bold backdrop-blur">Week {w} of {WEEKS}</span>
          <span className="text-sm opacity-85">{w ? phase(w).n : ""}{LIGHT.has(w) ? " · lighter week" : ""}</span>
        </div>
      </div>
      {/* Season track: one segment per phase */}
      <div className="mt-6 flex gap-1" aria-label={`Season ${Math.round((done / total) * 100)}% done`}>
        {PHASES.map((p) => {
          const len = p.b - p.a + 1, pos = Math.max(0, Math.min(len, w - p.a + (w >= p.a ? 1 : 0)));
          return <div key={p.n} className="h-2.5 overflow-hidden rounded-full bg-white/15" style={{ flex: len }}><div className="h-full rounded-full bg-gradient-to-r from-sun to-sun2" style={{ width: `${(pos / len) * 100}%` }} /></div>;
        })}
      </div>
      <div className="mt-1.5 flex text-[11px] font-semibold uppercase tracking-wide opacity-70">
        {PHASES.map((p) => <div key={p.n} style={{ flex: p.b - p.a + 1 }}>{p.n}</div>)}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Pill>🔥 {streak(data, me)}-day streak</Pill>
        <Pill>✅ {wk.plan ? `${wk.done}/${wk.plan}` : wk.done} done this week</Pill>
        <Pill>🏁 {fmt(RACE, { month: "short", day: "numeric" })} · Cochrane</Pill>
      </div>
    </div>
  );
}
const Pill = ({ children }: { children: React.ReactNode }) => <span className="rounded-full bg-black/25 px-3 py-1.5 text-sm font-semibold backdrop-blur">{children}</span>;
function Rest({ title, text }: { title: string; text: string }) {
  return <Card className="py-10 text-center"><div className="text-5xl">😴</div><h3 className="mt-3 font-display text-3xl font-bold uppercase">{title}</h3><p className="mx-auto mt-1 max-w-sm text-mute">{text}</p></Card>;
}
function TeamWeek() {
  const { data, me } = useStore();
  const t = today(), m = mondayOf(t);
  return (
    <Card>
      <div className="flex items-baseline justify-between"><h3 className="font-display text-xl font-bold uppercase">This week</h3><button onClick={() => go("week")} className="text-sm font-semibold text-sun">See week →</button></div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {[...PEOPLE].sort((a) => (a === me ? -1 : 1)).map((p) => {
          const c = completion(data, p, m, addDays(m, 6));
          return (
            <div key={p} className="flex flex-col items-center gap-2 rounded-2xl bg-card2 p-3">
              <Ring pct={c.pct ?? 0} size={76} color={p === "Parth" ? "var(--sun)" : "var(--swim)"}><Avatar p={p} size={40} /></Ring>
              <div className="text-center"><div className="font-semibold">{p === me ? "You" : p}</div><div className="text-sm text-mute">{c.plan ? `${c.done}/${c.plan}` : `${c.done} done`} · {levelOf(data, p)}</div></div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
