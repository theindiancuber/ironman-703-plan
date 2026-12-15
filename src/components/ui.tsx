import { useEffect, useState, type ReactNode } from "react";
import { Bike, Dumbbell, Flag, Footprints, Waves, X } from "lucide-react";
import type { Sport } from "../lib/plan";
import type { Person } from "../lib/types";

export function SportIcon({ sport, race, size = 20, className = "" }: { sport: Sport; race?: boolean; size?: number; className?: string }) {
  const I = race ? Flag : sport === "swim" ? Waves : sport === "bike" ? Bike : sport === "run" ? Footprints : sport === "strength" ? Dumbbell : Flag;
  return <I size={size} className={className} strokeWidth={2.2} aria-hidden />;
}
export function SportBadge({ sport, race, size = 44 }: { sport: Sport; race?: boolean; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-2xl text-white" style={{ width: size, height: size, background: race ? "linear-gradient(120deg,var(--sun),var(--sun2))" : `var(--${sport})` }}>
      <SportIcon sport={sport} race={race} size={size * 0.5} />
    </span>
  );
}
const AV: Record<Person, string> = { Parth: "linear-gradient(135deg,#FF6B35,#F7B32B)", Stefano: "linear-gradient(135deg,#1FB5D6,#2BD47D)" };
export function Avatar({ p, size = 32, ring }: { p: Person; size?: number; ring?: boolean }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full font-display font-bold text-white ${ring ? "ring-2 ring-bg" : ""}`} style={{ width: size, height: size, background: AV[p], fontSize: size * 0.45 }} aria-label={p}>
      {p[0]}
    </span>
  );
}
export function Ring({ pct, size = 64, stroke = 7, color = "var(--ok)", children }: { pct: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--card2)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}
export function Card({ children, className = "", ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-3xl border border-line bg-card p-4 md:p-5 ${className}`} {...rest}>{children}</div>;
}
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return <div className="mb-3 mt-7 flex items-end justify-between gap-3"><h2 className="font-display text-2xl font-bold uppercase tracking-wide">{children}</h2>{right}</div>;
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal aria-label={title}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="sheet-in relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-card p-5 pb-safe md:max-w-lg md:rounded-3xl md:p-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line md:hidden" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-bold uppercase">{title}</h2>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-card2" aria-label="Close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
// Tiny toast system
let push: (t: string, sub?: string) => void = () => {};
export const toast = (t: string, sub?: string) => push(t, sub);
export function Toaster() {
  const [m, setM] = useState<{ t: string; sub?: string; k: number } | null>(null);
  useEffect(() => { push = (t, sub) => setM({ t, sub, k: Date.now() }); }, []);
  useEffect(() => { if (!m) return; const id = setTimeout(() => setM(null), 3800); return () => clearTimeout(id); }, [m]);
  if (!m) return null;
  return (
    <div key={m.k} role="status" className="pop fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-bg shadow-2xl md:bottom-8">
      <div className="font-semibold">{m.t}</div>{m.sub && <div className="text-sm opacity-75">{m.sub}</div>}
    </div>
  );
}
