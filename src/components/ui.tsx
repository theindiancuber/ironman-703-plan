import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Sport } from "../lib/plan";
import type { Person } from "../lib/types";

export const btnPrimary = "inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-signal px-6 font-medium text-white transition active:scale-[.98] disabled:opacity-50";
export const btnSecondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink px-5 font-medium transition active:scale-[.98]";
export const btnQuiet = "inline-flex min-h-11 items-center gap-1.5 font-medium text-ink2 underline-offset-4 hover:text-ink hover:underline";

export const Label = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`label ${className}`}>{children}</div>;

/** Sport keyline dot. Sport colours live only in data. */
export const Dot = ({ sport, size = 8 }: { sport: Sport; size?: number }) => <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: `var(--${sport})` }} />;

/** Bib number per athlete. */
export const BIB: Record<Person, string> = { Parth: "703", Stefano: "704" };
export function Initial({ p, size = 28 }: { p: Person; size?: number }) {
  return <span className="grid shrink-0 place-items-center rounded-full border border-ink font-mono font-medium" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden>{p[0]}</span>;
}

export function Bib({ p, you, children }: { p: Person; you?: boolean; children?: ReactNode }) {
  const hole = "absolute size-2 rounded-full bg-paper ring-1 ring-rule";
  return (
    <div className="relative rounded-[14px] border border-rule bg-sheet px-5 pb-4 pt-5">
      <span className={`${hole} left-2.5 top-2.5`} /><span className={`${hole} right-2.5 top-2.5`} /><span className={`${hole} bottom-2.5 left-2.5`} /><span className={`${hole} bottom-2.5 right-2.5`} />
      <div className="flex items-start justify-between"><Label>IRONMAN 70.3 · Calgary 2027</Label><Label className={you ? "!text-signal" : ""}>{you ? "You" : "Teammate"}</Label></div>
      <div className="num mt-3 text-[88px]">{BIB[p]}</div>
      <div className="mt-1 font-mono text-sm font-medium uppercase tracking-[.14em]">{p}</div>
      {children}
    </div>
  );
}

/** The finisher stamp on a logged session. */
export function Stamp({ text, tone = "good" }: { text: string; tone?: "good" | "ink3" }) {
  return (
    <span className="stamp inline-grid size-[72px] place-items-center rounded-full border-2 text-center font-mono text-[9px] font-semibold uppercase leading-tight tracking-wider" style={{ color: `var(--${tone})`, borderColor: `var(--${tone})` }}>
      <span className="px-1">{text}</span>
    </span>
  );
}

/** Five-step scale labelled with words. */
export function Scale({ value, onChange, words, label, cols = 5 }: { value: number | null | undefined; onChange: (v: number) => void; words: string[]; label: string; cols?: number }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid overflow-hidden rounded-full border border-rule" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {words.map((w, i) => {
        const on = value === i + 1;
        return <button key={i} role="radio" aria-checked={on} onClick={() => onChange(i + 1)} className={`min-h-10 border-l border-rule px-1 text-[12px] font-medium first:border-l-0 ${on ? "bg-ink text-paper" : "text-ink2 hover:text-ink"}`}>{w}</button>;
      })}
    </div>
  );
}

export function Section({ title, right, children, className = "" }: { title: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`startline mt-10 pt-3 md:mt-14 ${className}`}>
      <div className="mb-4 flex items-baseline justify-between gap-3"><Label className="!text-ink">{title}</Label>{right}</div>
      {children}
    </section>
  );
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
      <div className="fade absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="sheet-in relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[14px] bg-paper px-5 pb-safe pt-4 md:max-w-xl md:rounded-[14px] md:p-8">
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 className="serif text-4xl">{title}</h2>
          <button onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-full border border-rule" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

let push: (t: string, sub?: string) => void = () => {};
export const toast = (t: string, sub?: string) => push(t, sub);
export function Toaster() {
  const [m, setM] = useState<{ t: string; sub?: string; k: number } | null>(null);
  useEffect(() => { push = (t, sub) => setM({ t, sub, k: Date.now() }); }, []);
  useEffect(() => { if (!m) return; const id = setTimeout(() => setM(null), 4200); return () => clearTimeout(id); }, [m]);
  if (!m) return null;
  return (
    <div key={m.k} role="status" className="fade fixed inset-x-4 bottom-20 z-[60] mx-auto max-w-md rounded-[14px] bg-ink px-5 py-4 text-paper md:bottom-8">
      <div className="serif text-2xl">{m.t}</div>{m.sub && <div className="mt-1 font-mono text-[12px] uppercase tracking-wider opacity-70">{m.sub}</div>}
    </div>
  );
}
