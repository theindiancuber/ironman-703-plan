import { useStore } from "../lib/store";
import { addDays, hms, mondayOf, today, fmt } from "../lib/dates";
import { completion, km, levelOf, mine, streak, totals } from "../lib/stats";
import { Bib, Dot, Label, Section } from "../components/ui";
import { PEOPLE, type Person } from "../lib/types";
import { nextMark, SPORT } from "../lib/fun";
import { TRACK_FROM } from "../lib/plan";

export function Team() {
  const { data, me } = useStore();
  const m = mondayOf(today());
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const [a, b] = people.map((p) => ({ p, pct: completion(data, p, m, addDays(m, 6)).pct ?? 0 }));
  const lead = a.pct === b.pct ? null : a.pct > b.pct ? a.p : b.p;
  const all = totals(data.workouts);
  return (
    <>
      <header className="pt-6 md:pt-12">
        <Label>Two athletes · one finish line · since {fmt(TRACK_FROM, { day: "numeric", month: "short" })}</Label>
        <h1 className="serif mt-2 text-[64px] md:text-[88px]">The team.</h1>
      </header>

      <Section title="This week, head to head" right={<Label>% of your own plan</Label>}>
        <div className="flex items-end justify-between">
          {[a, b].map((x, i) => (
            <div key={x.p} className={i ? "text-right" : ""}><div className="num text-[96px] md:text-[128px]" style={{ color: !lead || x.p === lead ? "var(--ink)" : "var(--ink3)" }}>{x.pct}</div><div className="font-medium">{x.p === me ? "You" : x.p}</div></div>
          ))}
        </div>
        <div className="mt-4 flex h-2 gap-[3px]"><div className="bg-signal" style={{ flex: a.pct || 0.0001 }} /><div className="bg-ink" style={{ flex: b.pct || 0.0001 }} /></div>
        <p className="serif mt-4 text-3xl">{lead ? `${lead === me ? "You're" : `${lead} is`} ahead by ${Math.abs(a.pct - b.pct)} points.` : "Dead even."} <span className="text-ink3">{lead === me ? "Hold it." : lead ? "Answer back." : "Someone make a move."}</span></p>
      </Section>

      <Section title="Bibs">
        <div className="grid gap-6 md:grid-cols-2">{people.map((p) => <Athlete key={p} p={p} you={p === me} />)}</div>
      </Section>

      <Section title="Together">
        <div className="grid grid-cols-3 gap-4">
          {(["swim", "bike", "run"] as const).map((s) => (
            <div key={s}><div className="flex items-center gap-2"><Dot sport={s} /><Label>{SPORT[s].label} · km</Label></div><div className="num mt-2 text-[64px] md:text-[96px]">{km(all[s].m)}</div></div>
          ))}
        </div>
        <p className="hair mt-6 pt-3 font-serif text-xl italic text-ink2">Lifetime journeys, badges and personal bests arrive in phase 3.</p>
      </Section>
    </>
  );
}
function Athlete({ p, you }: { p: Person; you: boolean }) {
  const { data } = useStore();
  const t = totals(mine(data, p));
  const sessions = Object.values(t).reduce((a, x) => a + x.n, 0), secs = Object.values(t).reduce((a, x) => a + x.s, 0);
  const season = completion(data, p, TRACK_FROM, today());
  const days = Array.from({ length: 28 }, (_, i) => addDays(today(), i - 27));
  return (
    <div>
      <Bib p={p} you={you}>
        <dl className="mt-5 grid grid-cols-4 gap-2 border-t border-rule pt-3 font-mono text-[12px] tab">
          {[["Streak", `${streak(data, p)}d`], ["Sessions", String(sessions)], ["Hours", secs ? hms(secs) : "0"], ["Plan", season.pct != null ? `${season.pct}%` : "–"]].map(([k, v]) => <div key={k}><dt className="label !text-[10px]">{k}</dt><dd className="mt-1 text-[15px] font-medium">{v}</dd></div>)}
        </dl>
        <Label className="mt-4">{levelOf(data, p) === "lean" ? "Lean · 6 a week" : "Middle · 7 a week"}</Label>
      </Bib>
      <div className="mt-5 space-y-3">
        {(["swim", "bike", "run"] as const).map((s) => {
          const mk = nextMark(s, t[s].m)!;
          return (
            <div key={s}>
              <div className="flex justify-between gap-3 font-mono text-[12px] tab"><span className="flex items-center gap-2"><Dot sport={s} size={6} />{s === "swim" ? `${Math.round(t[s].m).toLocaleString()} m` : `${km(t[s].m)} km`}</span><span className="truncate text-ink2">{mk.pct}% of {mk.name}</span></div>
              <div className="mt-1.5 h-[3px] bg-rule"><div className="h-full" style={{ width: `${mk.pct}%`, background: `var(--${s})` }} /></div>
            </div>
          );
        })}
      </div>
      <div className="mt-5"><Label className="mb-2">Last 28 days</Label><div className="grid grid-cols-[repeat(28,minmax(0,1fr))] gap-[3px]">{days.map((d) => {
        const n = data.workouts.filter((w) => w.person === p && w.date === d && w.status !== "skipped").length;
        return <div key={d} title={d} className="aspect-[1/2.4]" style={{ background: n ? "var(--ink)" : "var(--rule)", opacity: n ? Math.min(1, .55 + n * .3) : 1 }} />;
      })}</div></div>
    </div>
  );
}
