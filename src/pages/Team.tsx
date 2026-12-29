import { useStore } from "../lib/store";
import { addDays, hms, mondayOf, today, fmt } from "../lib/dates";
import { dist, fullWeeks, levelOf, mine, totals, weekSummary, weeksFinished } from "../lib/stats";
import { Label, More, PageHead, Section, SportIcon, Tag } from "../components/ui";
import { Device } from "../components/Band";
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
  const done = sums.reduce((a, s) => a + s.done, 0), total = sums.reduce((a, s) => a + s.total, 0);
  const both = weeksFinished(data, [...PEOPLE]), all = totals(data.workouts);
  return (
    <>
      <PageHead label="Two athletes · one finish line" title="The team" />

      <div className="mt-6 md:mt-10"><Device rows={people.map((p, i) => ({ name: p === me ? "You" : p, sum: sums[i] }))} /></div>
      <p className="mt-5 text-center text-[15px] text-ink2"><b className="font-semibold text-ink">{done} of {total}</b> between you this week · {both === 0 ? "no week finished by both yet" : `${both} ${both === 1 ? "week" : "weeks"} finished by both`}</p>

      {/* Two people, side by side, mirrored about the centre line. */}
      <div className="hair mt-10 grid gap-12 pt-8 sm:grid-cols-2 sm:gap-10 md:mt-14 md:pt-10">{people.map((p) => <Athlete key={p} p={p} you={p === me} />)}</div>

      <Section title={`Together since ${fmt(START, { day: "numeric", month: "short" })}`}>
        <div className="grid grid-cols-3 gap-2 text-center">
          {(["swim", "bike", "run"] as const).map((s) => (
            <div key={s} className="min-w-0">
              <span className="flex items-center justify-center gap-1.5 text-ink2"><SportIcon sport={s} size={18} /><Label>{SPORT[s].label}</Label></span>
              <span className="num mt-2.5 block text-[19px] md:text-[30px]">{dist(s, all[s].m)}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
function Athlete({ p, you }: { p: Person; you: boolean }) {
  const { data } = useStore();
  const ws = mine(data, p), t = totals(ws);
  const sessions = Object.values(t).reduce((a, x) => a + x.n, 0), secs = Object.values(t).reduce((a, x) => a + x.s, 0);
  const last = ws.filter((w) => w.status !== "skipped").sort((a, b) => (a.date + (a.created_at ?? "")).localeCompare(b.date + (b.created_at ?? ""))).pop();
  const run = fullWeeks(data, [p]);
  const days = Array.from({ length: 28 }, (_, i) => addDays(today(), i - 27));
  const trained = days.filter((d) => ws.some((w) => w.date === d && w.status !== "skipped"));
  return (
    <section className="text-center" aria-label={p}>
      <h2><Tag p={p} you={you} /></h2>
      <p className="mt-2 text-[15px] text-ink2">{last ? `${did(last)}.` : "Nothing logged yet."}</p>
      <dl className="mt-5 grid grid-cols-3 gap-2 tab">
        {[["Sessions", String(sessions)], ["Hours", secs ? hms(secs) : "0"], ["Full weeks", String(run)]].map(([k, v]) => <div key={k}><dd className="text-[19px] font-semibold">{v}</dd><dt className="label mt-0.5 !text-[11px]">{k}</dt></div>)}
      </dl>
      <div className="mt-3">
        <More label="More" hint={levelOf(data, p) === "lean" ? "Lean plan" : "Middle plan"}>
          <ul className="mx-auto w-fit space-y-1.5 text-left text-[14px] tab">
            {(["swim", "bike", "run"] as const).map((s) => <li key={s} className="flex items-start gap-2 text-ink2"><SportIcon sport={s} size={18} /><span><b className="font-semibold text-ink">{dist(s, t[s].m)}</b> · {nextMark(s, t[s].m)!.text}</span></li>)}
          </ul>
          <Label className="mb-2 mt-5 !text-[11px]">Last 28 days · moved on {trained.length}</Label>
          <div className="grid grid-cols-[repeat(28,minmax(0,1fr))] gap-[3px]" role="img" aria-label={`${p} trained on ${trained.length} of the last 28 days`}>
            {days.map((d) => <div key={d} className={`aspect-square rounded-full ${trained.includes(d) ? "bg-ink" : "bg-unlit"}`} />)}
          </div>
        </More>
      </div>
    </section>
  );
}
