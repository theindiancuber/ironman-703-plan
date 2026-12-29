import { useStore } from "../lib/store";
import { addDays, hms, mondayOf, today, fmt } from "../lib/dates";
import { dist, fullWeeks, levelOf, mine, totals, weekSummary, weekWords, weeksFinished } from "../lib/stats";
import { Label, Section, SportIcon, Tag } from "../components/ui";
import { SmallBand } from "../components/Band";
import { PEOPLE, type Person, type Workout } from "../lib/types";
import { nextMark, SPORT } from "../lib/fun";
import { START } from "../lib/plan";

const when = (d: string) => (d === today() ? "today" : d === addDays(today(), -1) ? "yesterday" : `on ${fmt(d, { weekday: "short", day: "numeric", month: "short" })}`);
const did = (w: Workout) => `${SPORT[w.sport].verb}${w.distance_m ? ` ${dist(w.sport, w.distance_m)}` : w.duration_s ? ` for ${Math.round(w.duration_s / 60)} min` : ""} ${when(w.date)}`;

export function Team() {
  const { data, me } = useStore();
  const m = mondayOf(today());
  const people = [...PEOPLE].sort((a) => (a === me ? -1 : 1));
  const sums = people.map((p) => weekSummary(data, p, m));
  const done = sums.reduce((a, s) => a + s.done, 0), part = sums.reduce((a, s) => a + s.part, 0), total = sums.reduce((a, s) => a + s.total, 0);
  const both = weeksFinished(data, [...PEOPLE]), all = totals(data.workouts);
  const words = `${done} of ${total} sessions done between you${part ? `, ${part} part done` : ""}`;
  return (
    <>
      <header className="pt-5 md:pt-10">
        <Label>Two athletes · one finish line</Label>
        <h1 className="cond mt-2 text-[44px] md:text-[56px]">The team</h1>
      </header>

      <Section title="This week, together">
        <p className="cond text-[30px]">{words}</p>
        <div className="mt-3"><SmallBand sums={sums} label={`This week together: ${words}`} /></div>
        <p className="mt-3 text-[15px] text-ink2">{both === 0 ? "No week finished by both of you yet. This one can be the first." : `${both} ${both === 1 ? "week" : "weeks"} finished by both of you so far.`}</p>
      </Section>

      {people.map((p) => <Athlete key={p} p={p} you={p === me} />)}

      <Section title={`Together since ${fmt(START, { day: "numeric", month: "short" })}`}>
        {(["swim", "bike", "run"] as const).map((s) => (
          <div key={s} className="hair flex items-center justify-between gap-4 py-3 first:border-t-0">
            <span className="flex items-center gap-2 text-ink2"><SportIcon sport={s} /><Label>{SPORT[s].label}</Label></span>
            <span className="num text-[34px]">{dist(s, all[s].m)}</span>
          </div>
        ))}
      </Section>
    </>
  );
}
function Athlete({ p, you }: { p: Person; you: boolean }) {
  const { data } = useStore();
  const ws = mine(data, p), t = totals(ws), sum = weekSummary(data, p, mondayOf(today()));
  const sessions = Object.values(t).reduce((a, x) => a + x.n, 0), secs = Object.values(t).reduce((a, x) => a + x.s, 0);
  const last = ws.filter((w) => w.status !== "skipped").sort((a, b) => (a.date + (a.created_at ?? "")).localeCompare(b.date + (b.created_at ?? ""))).pop();
  const run = fullWeeks(data, [p]);
  const days = Array.from({ length: 28 }, (_, i) => addDays(today(), i - 27));
  const trained = days.filter((d) => ws.some((w) => w.date === d && w.status !== "skipped"));
  return (
    <Section title={<Tag p={p} you={you} />} right={<Label>{levelOf(data, p) === "lean" ? "Lean · 6 a week" : "Middle · 7 a week"}</Label>}>
      <div className="flex items-baseline justify-between gap-3"><span className="font-semibold">{weekWords(sum)}</span>{sum.open > 0 && <span className="text-[14px] text-ink2">{sum.open} still open</span>}</div>
      <div className="mt-2"><SmallBand sums={[sum]} label={`${p} this week: ${weekWords(sum)}`} /></div>
      <p className="mt-3 text-[15px] text-ink2">{last ? `${did(last)}.` : "Nothing logged yet."}</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 tab">
        {[["Sessions", String(sessions)], ["Hours", secs ? hms(secs) : "0"], ["Full weeks in a row", String(run)]].map(([k, v]) => <div key={k}><dt className="label !text-[11px]">{k}</dt><dd className="mt-0.5 text-[17px] font-semibold">{v}</dd></div>)}
      </dl>
      <ul className="mt-4 space-y-1.5 text-[14px] tab">
        {(["swim", "bike", "run"] as const).map((s) => <li key={s} className="flex items-start gap-2 text-ink2"><SportIcon sport={s} size={18} /><span><b className="font-semibold text-ink">{dist(s, t[s].m)}</b> · {nextMark(s, t[s].m)!.text}</span></li>)}
      </ul>
      <div className="mt-4">
        <Label className="mb-2 !text-[11px]">Last 28 days · trained on {trained.length}</Label>
        <div className="grid grid-cols-[repeat(28,minmax(0,1fr))] gap-[3px]" role="img" aria-label={`${p} trained on ${trained.length} of the last 28 days`}>
          {days.map((d) => <div key={d} className={`aspect-[1/2.2] ${trained.includes(d) ? "bg-ink" : "bg-unlit"}`} />)}
        </div>
      </div>
    </Section>
  );
}
