import { STATES, type SessState } from "../lib/stats";

/** A session's state as one small light. Three looks only: lit (done), half (part done), a ring (today).
 *  Everything not done yet, or not done at all, is simply dark. The words are there for screen readers. */
export function Led({ state, who }: { state: SessState; who?: string }) {
  const look = state === "done" ? "bg-ink" : state === "partial" ? "bg-[linear-gradient(90deg,var(--ink)_50%,var(--unlit)_50%)]" : state === "todo" ? "border-2 border-ink" : state === "none" ? "" : "bg-unlit";
  return <span className="inline-grid size-5 place-items-center"><span className={`block size-3 rounded-full ${look}`} /><span className="sr-only">{who ? `${who}: ` : ""}{STATES[state].label || "nothing planned"}</span></span>;
}
/** The key for the lights. */
export const LedKey = () => (
  <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] text-ink2" aria-hidden>
    <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-ink" />done</span>
    <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-[linear-gradient(90deg,var(--ink)_50%,var(--unlit)_50%)]" />part</span>
    <span className="flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-ink" />today</span>
  </p>
);
