import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import type { Sport } from "../lib/plan";
import type { Person } from "../lib/types";

// One glossy lens-coloured pill for the thing you came to do; chrome pills for everything else.
export const btnPrimary = "btn-iri inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-7 text-[17px] font-semibold transition active:scale-[.97] disabled:opacity-50";
export const btnSecondary = "btn-chrome inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold transition active:scale-[.97] disabled:opacity-50";
export const btnQuiet = "inline-flex min-h-11 items-center gap-1.5 font-medium text-ink2 underline underline-offset-4 hover:text-ink";

export const Label = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`label ${className}`}>{children}</div>;

const PATHS: Record<Sport, ReactNode> = {
  swim: <><circle cx="14" cy="5.5" r="1.8" /><path d="M4 10l4-3 3 3" /><path d="M2 14c1.6 0 1.6-1.4 3.2-1.4S6.8 14 8.4 14s1.6-1.4 3.2-1.4 1.6 1.4 3.2 1.4 1.6-1.4 3.2-1.4" /><path d="M2 17.5c1.6 0 1.6-1.4 3.2-1.4s1.6 1.4 3.2 1.4 1.6-1.4 3.2-1.4 1.6 1.4 3.2 1.4 1.6-1.4 3.2-1.4" /></>,
  bike: <><circle cx="4.5" cy="13.5" r="3" /><circle cx="15.5" cy="13.5" r="3" /><path d="M4.5 13.5L8 7h5l2.5 6.5M8 7l3 6.5M12 5h2" /></>,
  run: <><circle cx="12.8" cy="3.8" r="1.7" /><path d="M6.5 9.2l3.2-2 3 1.2 1.6 2.4 2.2.6" /><path d="M9.7 7.2l-1 4.6 3.2 2.4-.9 4" /><path d="M8.7 11.8l-1.9 3.4H3.6" /></>,
  strength: <path d="M2.5 8v4M5.5 6v8M14.5 6v8M17.5 8v4M5.5 10h9" />,
  other: <><circle cx="10" cy="10" r="6.5" /><path d="M10 6.5V10l2.5 1.5" /></>,
};
/** Sports are told apart by icon and word, never by colour. */
export const SportIcon = ({ sport, size = 20 }: { sport: Sport; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>{PATHS[sport]}</svg>
);

/** Bib number per athlete. */
export const BIB: Record<Person, string> = { Parth: "703", Stefano: "704" };
/** A small name tag: bib number and name. The full bib is saved for race week. */
export const Tag = ({ p, you }: { p: Person; you?: boolean }) => (
  <span className="inline-flex items-baseline gap-2"><span className="num text-[20px]">{BIB[p]}</span><span className="text-[15px] font-semibold uppercase tracking-[.1em]">{you ? "You" : p}</span></span>
);

/** Five-step scale labelled with words. Arrow keys move the choice. */
export function Scale({ value, onChange, words, label, cols = 5 }: { value: number | null | undefined; onChange: (v: number) => void; words: string[]; label: string; cols?: number }) {
  const key = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    onChange(Math.min(words.length, Math.max(1, (value ?? (step > 0 ? 0 : words.length + 1)) + step)));
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={key} className="grid overflow-hidden rounded-full border border-rule bg-sheet" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {words.map((w, i) => {
        const on = value === i + 1;
        return <button key={i} type="button" role="radio" aria-checked={on} tabIndex={on || (value == null && i === 0) ? 0 : -1} onClick={() => onChange(i + 1)} className={`min-h-11 border-l border-rule px-1 text-[13px] font-medium first:border-l-0 ${on ? "bg-ink text-paper" : "text-ink2 hover:text-ink"}`}>{w}</button>;
      })}
    </div>
  );
}

/** Every page starts the same way, on the centre line: a small context line, then one title.
 *  Previous and next, when a page has them, sit either side of the title. */
export function PageHead({ label, title, prev, next, children }: { label: ReactNode; title: ReactNode; prev?: ReactNode; next?: ReactNode; children?: ReactNode }) {
  return (
    <header className="pt-6 text-center md:pt-12">
      <Label>{label}</Label>
      <div className="mt-2 grid grid-cols-[44px_1fr_44px] items-center gap-2"><span>{prev}</span><h1 className="disp text-[30px] md:text-[44px]">{title}</h1><span>{next}</span></div>
      {children}
    </header>
  );
}
export const navBtn = "grid size-11 place-items-center rounded-full text-ink2 hover:bg-sheet hover:text-ink disabled:opacity-30";

/** A section: a centred small heading over a hairline. Pass `right` only for table-like headers. */
export function Section({ title, right, children, className = "" }: { title: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`hair mt-10 pt-5 md:mt-14 ${className}`}>
      <div className={`mb-4 flex items-center gap-3 ${right ? "justify-between" : "justify-center"}`}><h2 className="label !text-ink">{title}</h2>{right}</div>
      <div>{children}</div>
    </section>
  );
}

/** Secondary content stays folded away until asked for. `row` looks like a settings row; the default is a centred link. */
export function More({ label, hint, row, children }: { label: ReactNode; hint?: ReactNode; row?: boolean; children: ReactNode }) {
  return (
    <details className={`group ${row ? "hair first:border-t-0" : ""}`}>
      <summary className={`flex min-h-12 cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden ${row ? "justify-between py-2 text-ink" : "mx-auto w-fit text-ink2 hover:text-ink"}`}>
        <span>{label}{hint && <span className="ml-2 text-[14px] font-normal text-ink2">{hint}</span>}</span>
        <ChevronDown size={16} className="shrink-0 text-ink2 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <div className={row ? "pb-5" : "pt-2"}>{children}</div>
    </details>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !box.current) return;
      // keep Tab inside the open sheet
      const f = [...box.current.querySelectorAll<HTMLElement>("button, input, textarea, select, [tabindex='0']")].filter((x) => !x.hasAttribute("disabled"));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; before?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal aria-label={title}>
      <div className="fade absolute inset-0 bg-black/55" onClick={onClose} />
      <div ref={box} tabIndex={-1} className="sheet-in relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border-t border-rule bg-paper px-5 pb-safe pt-5 outline-none md:max-w-xl md:rounded-[28px] md:border md:p-8">
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 className="disp text-[24px] md:text-[28px]">{title}</h2>
          <button type="button" onClick={onClose} className="btn-chrome grid size-11 shrink-0 place-items-center rounded-full" aria-label="Close"><X size={18} /></button>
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
    <div key={m.k} role="status" className="fade fixed inset-x-4 bottom-20 z-[60] mx-auto max-w-md rounded-[22px] bg-ink px-5 py-4 text-paper md:bottom-8">
      <div className="text-[17px] font-semibold">{m.t}</div>{m.sub && <div className="mt-0.5 text-[14px] opacity-80">{m.sub}</div>}
    </div>
  );
}
