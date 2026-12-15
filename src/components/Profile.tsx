import { useStore } from "../lib/store";
import { addDays, today, diff } from "../lib/dates";
import { PHASES, START, WEEKS, weekMinutes } from "../lib/plan";
import { completion } from "../lib/stats";
import { go } from "../lib/router";

const MAX = Math.max(...Array.from({ length: WEEKS }, (_, i) => weekMinutes(i + 1)));
/** The season as a race elevation profile: one bar per week, height = planned minutes. */
export function Profile({ compact }: { compact?: boolean }) {
  const { data, me } = useStore();
  const cur = Math.floor(diff(START, today()) / 7) + 1;
  return (
    <div>
      <div className={`flex items-end gap-[3px] ${compact ? "h-16" : "h-28 md:h-36"}`} role="img" aria-label={`Season profile: week ${cur} of ${WEEKS}`}>
        {Array.from({ length: WEEKS }, (_, i) => {
          const w = i + 1, h = (weekMinutes(w) / MAX) * 100, mon = addDays(START, i * 7);
          const c = w <= cur ? completion(data, me, mon, addDays(mon, 6)) : null;
          // holiday weeks have no required sessions: any logged session fills the bar
          const pct = !c ? 0 : c.pct ?? (data.workouts.some((o) => o.person === me && o.date >= mon && o.date <= addDays(mon, 6) && o.status !== "skipped") ? 100 : 0);
          const isCur = w === cur;
          return (
            <button key={w} onClick={() => go("week", { m: mon })} aria-label={`Week ${w}`} className="group relative h-full flex-1" title={`Week ${w}`}>
              <span className="absolute inset-x-0 bottom-0 block" style={{ height: `${Math.max(h, 6)}%`, background: isCur ? "color-mix(in srgb, var(--signal) 22%, transparent)" : "var(--rule)" }}>
                <span className="absolute inset-x-0 bottom-0 block" style={{ height: `${pct}%`, background: isCur ? "var(--signal)" : "var(--ink)" }} />
              </span>
            </button>
          );
        })}
      </div>
      {!compact && (
        <div className="mt-2 flex gap-[3px]">
          {PHASES.map((p) => <div key={p.n} className={`hair pt-1.5 ${p.n === "Taper" ? "text-right" : "overflow-hidden"}`} style={{ flex: p.b - p.a + 1 }}><span className={`label !text-[10px] whitespace-nowrap ${p.b - p.a < 3 && p.n !== "Taper" ? "max-sm:hidden" : ""}`}>{p.n}</span></div>)}
        </div>
      )}
    </div>
  );
}
