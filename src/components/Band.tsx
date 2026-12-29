import { useEffect, useId, useRef, useState } from "react";
import { LIGHTS, weekWords, type WeekSum } from "../lib/stats";

// 5 x 7 dot-matrix digits. Unlit dots stay faintly visible, like a real display.
const DOTS: Record<string, string> = { 0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110", 2: "01110100010000100010001000100011111", 3: "11110000010000101110000010000111110", 4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110", 6: "00110010001000011110100011000101110", 7: "11111000010001000100010000100001000", 8: "01110100011000101110100011000101110", 9: "01110100011000101111000010001001100", "%": "11001110100001000100010000101110011" };
/** The dot-matrix percentage, lit ruby to gold, green at 100%. Decorative: the words beside it say the same thing. */
export function DotNumber({ text, dot = 8, full = false }: { text: string; dot?: number; full?: boolean }) {
  const id = useId(), gap = Math.round(dot / 2), pitch = dot + gap, gw = 5 * dot + 4 * gap + dot * 1.5, w = text.length * gw - dot * 1.5, h = 7 * dot + 6 * gap;
  return (
    <svg width={Math.round(w)} height={Math.round(h)} viewBox={`0 0 ${w} ${h}`} aria-hidden className="shrink-0">
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={h} x2={w} y2="0">
        {["var(--i0)", "var(--i1)", "var(--i2)", "var(--i3)"].map((c, i) => <stop key={i} offset={[0, 0.4, 0.78, 1][i]} style={{ stopColor: c }} />)}
      </linearGradient></defs>
      {[...text].map((ch, g) => [...(DOTS[ch] ?? DOTS[0])].map((on, i) => (
        <circle key={`${g}-${i}`} cx={g * gw + (i % 5) * pitch + dot / 2} cy={Math.floor(i / 5) * pitch + dot / 2} r={dot / 2} fill={on === "1" ? (full ? "var(--p2)" : `url(#${id})`) : "var(--unlit)"} />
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
// Colour runs along the row by position: red, then yellow, then green.
const ramp = (t: number) => (t < 0.5 ? `color-mix(in srgb, var(--p1) ${Math.round(t * 200)}%, var(--p0))` : `color-mix(in srgb, var(--p2) ${Math.round((t - 0.5) * 200)}%, var(--p1))`);

/** One row of round lights: 4 per required session, filled from the left. Percentage = lit ÷ all lights. */
function Lights({ sum, lit }: { sum: WeekSum; lit: number }) {
  const total = sum.total * LIGHTS;
  return (
    <div className="flex items-center gap-[5px] md:gap-[7px]" aria-hidden>
      {Array.from({ length: sum.total }, (_, g) => (
        <span key={g} className="flex flex-1 gap-[2px] md:gap-[3px]">
          {Array.from({ length: LIGHTS }, (_, k) => { const i = g * LIGHTS + k; return <i key={k} className="light aspect-square flex-1 rounded-full" style={{ background: i < lit ? ramp(total > 1 ? i / (total - 1) : 0) : "var(--unlit)" }} />; })}
        </span>
      ))}
      {sum.total === 0 && <span className="h-2 flex-1 rounded-full bg-unlit" />}
    </div>
  );
}
function Row({ name, note, sum }: { name: string; note?: string; sum: WeekSum }) {
  const lit = useLit(sum.lit);
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="label !text-ink">{name}{note && <span className="ml-2 font-medium normal-case tracking-normal text-ink2">{note}</span>}</span>
        <span className="text-[13px] font-semibold tab">{sum.done} of {sum.total}{sum.part ? <span className="font-normal text-ink2"> +{sum.part} part</span> : ""}{sum.bonus ? <span className="font-normal text-ink2"> +bonus</span> : ""}</span>
      </div>
      <Lights sum={sum} lit={lit} />
    </div>
  );
}

export type BandRow = { name: string; note?: string; sum: WeekSum };
/** The device: a dark glossy capsule with a row of lights for each of you. `hero` adds your big number on top.
 *  It looks the same in both themes, so the lights are always bright on black. One screen reader label. */
export function Device({ rows, hero }: { rows: BandRow[]; hero?: boolean }) {
  const me = rows[0].sum, lit = useLit(me.lit), pct = me.lights ? Math.round((lit / me.lights) * 100) : 0, full = me.total > 0 && lit >= me.lights;
  const label = rows.map((r) => `${r.name}: ${weekWords(r.sum)}${r.sum.bonus ? ", plus the bonus run" : ""}`).join(". ");
  return (
    <div className="device mx-auto w-full max-w-[480px] px-6 py-7 md:px-10 md:py-10" role="img" aria-label={`This week. ${label}`}>
      {hero && (
        <>
          <div className="num-sm flex justify-center"><DotNumber text={`${pct}%`} dot={8} full={full} /></div>
          <div className="num-lg justify-center"><DotNumber text={`${pct}%`} dot={11} full={full} /></div>
        </>
      )}
      <div className={`space-y-5 ${hero ? "mt-7 md:mt-9" : ""}`}>{rows.map((r) => <Row key={r.name} {...r} />)}</div>
    </div>
  );
}
