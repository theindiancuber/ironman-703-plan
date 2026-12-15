import { useStore } from "../lib/store";
import { addDays, hms, mondayOf, today, fmt } from "../lib/dates";
import { completion, km, levelOf, mine, streak, totals } from "../lib/stats";
import { Avatar, Card, SportIcon } from "../components/ui";
import { PEOPLE, type Person } from "../lib/types";
import { nextMark, SPORT } from "../lib/fun";
import { TRACK_FROM } from "../lib/plan";

export function Team() {
  const { data, me } = useStore();
  const m = mondayOf(today());
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const wk = people.map((p) => ({ p, c: completion(data, p, m, addDays(m, 6)) }));
  const [a, b] = wk;
  const lead = (a.c.pct ?? 0) === (b.c.pct ?? 0) ? null : (a.c.pct ?? 0) > (b.c.pct ?? 0) ? a : b;
  const all = totals(data.workouts);
  return (
    <>
      <div className="mt-6 md:mt-10"><h1 className="font-display text-5xl font-extrabold uppercase leading-none">Team</h1><p className="text-mute">Two athletes, one finish line. Counting from {fmt(TRACK_FROM, { month: "short", day: "numeric" })}.</p></div>

      <div className="hero-bg mt-5 rounded-3xl p-5 text-white md:p-6">
        <div className="text-xs font-bold uppercase tracking-wider opacity-80">This week's head-to-head · % of your own plan, so it's fair</div>
        <div className="mt-3 flex items-center justify-between gap-4">
          {wk.map(({ p, c }, i) => (
            <div key={p} className={`flex items-center gap-3 ${i ? "flex-row-reverse text-right" : ""}`}>
              <Avatar p={p} size={52} />
              <div><div className="font-display text-5xl font-extrabold leading-none">{c.pct ?? 0}%</div><div className="text-sm opacity-80">{p === me ? "You" : p}{lead?.p === p ? " 👑" : ""}</div></div>
            </div>
          ))}
        </div>
        <div className="mt-4 text-center font-semibold opacity-90">{lead ? `${lead.p === me ? "You're" : `${lead.p} is`} ahead this week. ${lead.p === me ? "Keep it up!" : "Time to answer back."}` : "Dead even. Somebody make a move."}</div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">{people.map((p) => <Athlete key={p} p={p} />)}</div>

      <Card className="mt-5">
        <h3 className="font-display text-xl font-bold uppercase">Together so far</h3>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          {(["swim", "bike", "run"] as const).map((s) => (
            <div key={s} className="rounded-2xl bg-card2 p-3"><span style={{ color: SPORT[s].color }}><SportIcon sport={s} className="mx-auto" /></span><div className="mt-1 font-display text-3xl font-bold leading-none">{km(all[s].m)}</div><div className="text-xs text-mute">km {SPORT[s].verb}</div></div>
          ))}
        </div>
        <p className="mt-3 text-center text-sm text-mute">Lifetime journeys, badges and fun stats are coming in phase 3.</p>
      </Card>
    </>
  );
}
function Athlete({ p }: { p: Person }) {
  const { data, me } = useStore();
  const t = totals(mine(data, p));
  const sessions = Object.values(t).reduce((a, x) => a + x.n, 0), secs = Object.values(t).reduce((a, x) => a + x.s, 0);
  const season = completion(data, p, TRACK_FROM, today());
  const last7 = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar p={p} size={48} />
        <div className="flex-1"><div className="font-display text-2xl font-bold uppercase leading-none">{p === me ? `${p} (you)` : p}</div><div className="text-sm text-mute">{levelOf(data, p) === "lean" ? "Lean · 6/week" : "Middle · 7/week"}</div></div>
        <div className="text-right"><div className="font-display text-3xl font-bold leading-none">🔥{streak(data, p)}</div><div className="text-xs text-mute">day streak</div></div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Stat v={String(sessions)} l="sessions" /><Stat v={secs ? hms(secs) : "0"} l="training" /><Stat v={season.pct != null ? `${season.pct}%` : "–"} l="of plan done" />
      </div>
      <div className="mt-4 space-y-3">
        {(["swim", "bike", "run"] as const).map((s) => {
          const mk = nextMark(s, t[s].m)!;
          return (
            <div key={s}>
              <div className="flex justify-between text-sm"><span className="font-semibold" style={{ color: SPORT[s].color }}>{SPORT[s].label} · {s === "swim" ? `${Math.round(t[s].m).toLocaleString()} m` : `${km(t[s].m)} km`}</span><span className="text-mute">{mk.pct}% of {mk.name}</span></div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-card2"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${mk.pct}%`, background: SPORT[s].color }} /></div>
            </div>
          );
        })}
      </div>
      <div className="mt-4"><div className="mb-1 text-xs font-semibold text-mute">Last 14 days</div><div className="flex gap-1">{last7.map((d) => {
        const n = data.workouts.filter((w) => w.person === p && w.date === d && w.status !== "skipped").length;
        return <div key={d} title={d} className="h-7 flex-1 rounded-md" style={{ background: n ? (p === "Parth" ? "var(--sun)" : "var(--swim)") : "var(--card2)", opacity: n ? Math.min(1, 0.5 + n * 0.25) : 1 }} />;
      })}</div></div>
    </Card>
  );
}
const Stat = ({ v, l }: { v: string; l: string }) => <div className="rounded-2xl bg-card2 p-2"><div className="font-display text-2xl font-bold leading-tight">{v}</div><div className="text-[11px] text-mute">{l}</div></div>;
