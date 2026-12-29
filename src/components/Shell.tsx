import type { ReactNode } from "react";
import { go } from "../lib/router";
import { useStore } from "../lib/store";
import { daysToRace, fullWeeks } from "../lib/stats";
import { BIB, Label } from "./ui";

const TABS = [["today", "Today"], ["week", "Week"], ["log", "Log"], ["team", "Team"], ["me", "Me"]] as const;
export function Shell({ page, children }: { page: string; children: ReactNode }) {
  const { me, data, demo } = useStore();
  const run = fullWeeks(data, [me]);
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-rule px-6 py-7 md:flex">
        <div className="num text-[40px]">70.3</div>
        <Label className="mt-1">Calgary · 25 Jul 2027</Label>
        <nav className="mt-10 flex flex-col" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
              className={`hair flex min-h-12 items-center justify-between text-left text-[13px] font-semibold uppercase tracking-[.08em] ${page === id ? "text-ink" : "text-ink2 hover:text-ink"}`}>
              {label}{page === id && <span className="h-[2px] w-5 bg-ink" />}
            </button>
          ))}
        </nav>
        <div className="mt-auto hair pt-3">
          <Label>Bib {BIB[me]} · {me}</Label>
          <div className="mt-2 text-[14px] text-ink2 tab"><b className="font-semibold text-ink">{daysToRace()}</b> days to go{run > 0 && <> · <b className="font-semibold text-ink">{run}</b> full {run === 1 ? "week" : "weeks"} in a row</>}</div>
          {demo && <Label className="mt-4">Demo · made-up data</Label>}
        </div>
      </aside>

      <main className="mx-auto w-full max-w-[760px] px-5 pb-28 pt-safe md:px-10 md:pb-16">
        {demo && <Label className="pt-3 md:hidden">Demo · made-up data · nothing saved online</Label>}
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper pb-safe md:hidden" aria-label="Sections">
        <div className="mx-auto flex max-w-lg">
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
              className={`relative flex min-h-14 flex-1 items-center justify-center text-[12px] font-semibold uppercase tracking-[.08em] ${page === id ? "text-ink" : "text-ink2"}`}>
              {page === id && <span className="absolute top-0 h-[2px] w-8 bg-ink" />}{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
