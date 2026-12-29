import { useStore } from "../lib/store";
import { addDays, today, diff } from "../lib/dates";
import { PHASES, START, WEEKS, weekMinutes } from "../lib/plan";
import { weekSummary } from "../lib/stats";
import { go } from "../lib/router";

const MAX = Math.max(...Array.from({ length: WEEKS }, (_, i) => weekMinutes(i + 1)));
/** The season as a course profile: one bar per week. Height is planned time; the filled part is what you did. */
export function Profile({ week }: { week: number }) {
  const { data, me } = useStore();
  const cur = Math.min(WEEKS + 1, Math.max(0, Math.floor(diff(START, today()) / 7) + 1));
  // One tap target for the whole chart: the bar under the pointer picks the week. Arrow buttons do the same by keyboard.
  const pick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), i = Math.min(WEEKS - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * WEEKS)));
    go("week", { m: addDays(START, i * 7) });
  };
  return (
    <div>
      <div className="flex h-24 cursor-pointer items-end gap-[3px] md:h-28" role="img" aria-label={`Season chart, planned time per week. Showing week ${week || "none"} of ${WEEKS}. The biggest week is ${Math.round(MAX / 60)} hours.`} onClick={pick}>
        {Array.from({ length: WEEKS }, (_, i) => {
          const w = i + 1, h = (weekMinutes(w) / MAX) * 100;
          const pct = w <= cur ? weekSummary(data, me, addDays(START, i * 7)).pct : 0;
          return (
            <span key={w} className="relative h-full flex-1">
              <span className="absolute inset-x-0 bottom-0 block overflow-hidden rounded-full bg-miss" style={{ height: `${Math.max(h, 8)}%` }}>
                <span className="absolute inset-x-0 bottom-0 block rounded-full bg-ink" style={{ height: `${pct}%` }} />
              </span>
              {w === week && <span className="iri absolute inset-x-0 -bottom-[8px] block h-[4px] rounded-full" />}
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex gap-[3px]">
        {PHASES.map((p) => <div key={p.n} className={`hair pt-1.5 ${p.n === "Taper" ? "text-right" : "overflow-hidden"}`} style={{ flex: p.b - p.a + 1 }}><span className={`label !text-[11px] whitespace-nowrap ${p.b - p.a < 3 && p.n !== "Taper" ? "max-lg:hidden" : ""}`}>{p.n}</span></div>)}
      </div>
    </div>
  );
}
