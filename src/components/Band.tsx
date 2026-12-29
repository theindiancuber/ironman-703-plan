import { useEffect, useRef, useState } from "react";
import { LIGHTS, weekWords, type WeekSum } from "../lib/stats";

// 5 x 7 dot-matrix digits, drawn so unlit dots stay faintly visible.
const DOTS: Record<string, string> = { 0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110", 2: "01110100010000100010001000100011111", 3: "11110000010000101110000010000111110", 4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110", 6: "00110010001000011110100011000101110", 7: "11111000010001000100010000100001000", 8: "01110100011000101110100011000101110", 9: "01110100011000101111000010001001100", "%": "11001110100001000100010000101110011" };
/** The dot-matrix percentage. Decorative: the words beside it always say the same thing. */
export function DotNumber({ text, dot = 6, full = false }: { text: string; dot?: number; full?: boolean }) {
  const gap = Math.round(dot / 2), pitch = dot + gap, gw = 5 * dot + 4 * gap + dot * 1.5, w = text.length * gw - dot * 1.5, h = 7 * dot + 6 * gap;
  return (
    <svg width={Math.round(w)} height={Math.round(h)} viewBox={`0 0 ${w} ${h}`} aria-hidden className="shrink-0">
      {[...text].map((ch, g) => [...(DOTS[ch] ?? DOTS[0])].map((on, i) => (
        <circle key={`${g}-${i}`} cx={g * gw + (i % 5) * pitch + dot / 2} cy={Math.floor(i / 5) * pitch + dot / 2} r={dot / 2} fill={on === "1" ? (full ? "var(--p2)" : "var(--ink)") : "color-mix(in srgb, var(--unlit) 55%, var(--paper))"} />
      )))}
    </svg>
  );
}

const still = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Lights switch on one after another when the count goes up. Nothing plays on open. */
export function useLit(target: number) {
  const [shown, setShown] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    if (target <= cur.current || still()) { cur.current = target; setShown(target); return; }
    const id = setInterval(() => { cur.current = Math.min(target, cur.current + 1); setShown(cur.current); if (cur.current >= target) clearInterval(id); }, Math.max(25, Math.min(70, 560 / (target - cur.current))));
    return () => { clearInterval(id); cur.current = target; };
  }, [target]);
  return shown;
}
// Colour runs along the band by position: orange, then yellow, then green.
const ramp = (t: number) => (t < 0.5 ? `color-mix(in srgb, var(--p1) ${Math.round(t * 200)}%, var(--p0))` : `color-mix(in srgb, var(--p2) ${Math.round((t - 0.5) * 200)}%, var(--p1))`);

/** The row of lights: 4 per required session, filled from the left. Percentage = lit ÷ all lights. */
export function Lights({ sums, lit, small }: { sums: WeekSum[]; lit: number; small?: boolean }) {
  const groups = sums.reduce((a, s) => a + s.total, 0), total = groups * LIGHTS, bonus = sums.some((s) => s.bonus);
  return (
    <div className={`flex items-center ${small ? "gap-[4px]" : "gap-[6px]"}`} aria-hidden>
      <span className="size-2 shrink-0" />
      {Array.from({ length: groups }, (_, g) => (
        <span key={g} className={`flex flex-1 ${small ? "gap-[1.5px]" : "gap-[2.5px]"}`}>
          {Array.from({ length: LIGHTS }, (_, k) => { const i = g * LIGHTS + k; return <i key={k} className={`light flex-1 ${small ? "h-2 rounded-[1.5px]" : "h-4 rounded-[2px]"}`} style={{ background: i < lit ? ramp(total > 1 ? i / (total - 1) : 0) : "var(--unlit)" }} />; })}
        </span>
      ))}
      {groups === 0 && <span className="h-4 flex-1 rounded-[2px] bg-unlit" />}
      <span className="size-2 shrink-0 rounded-full border-[1.5px]" style={bonus ? { background: "var(--p2)", borderColor: "var(--p2)" } : { borderColor: "var(--miss)" }} />
    </div>
  );
}

/** The hero: the dot-matrix percentage, one quiet line of words, and the lights. One screen reader label. */
export function WeekBand({ sum, sub }: { sum: WeekSum; sub?: string }) {
  const lit = useLit(sum.lit), pct = sum.lights ? Math.round((lit / sum.lights) * 100) : 0, full = sum.total > 0 && lit >= sum.lights;
  return (
    <div role="img" aria-label={`This week: ${weekWords(sum)}, ${sum.pct} percent${sum.bonus ? ", plus the bonus run" : ""}`}>
      <div className="flex justify-center md:hidden"><DotNumber text={`${pct}%`} dot={8} full={full} /></div>
      <div className="hidden justify-center md:flex"><DotNumber text={`${pct}%`} dot={12} full={full} /></div>
      <div className="mt-5 text-center text-[15px] text-ink2 md:mt-7">{weekWords(sum)} this week{sub ? ` · ${sub}` : ""}</div>
      <div className="mx-auto mt-4 max-w-[440px]"><Lights sums={[sum]} lit={lit} /></div>
    </div>
  );
}
/** Small band with its words, for lists of people and weeks. */
export function SmallBand({ sums, label }: { sums: WeekSum[]; label: string }) {
  const lit = useLit(sums.reduce((a, s) => a + s.lit, 0));
  return <div role="img" aria-label={label}><Lights sums={sums} lit={lit} small /></div>;
}
