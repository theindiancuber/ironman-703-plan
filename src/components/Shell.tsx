import type { ReactNode } from "react";
import { go } from "../lib/router";
import { useStore } from "../lib/store";
import { daysToRace, streak } from "../lib/stats";
import { BIB, Label } from "./ui";

const TABS = [["today", "Today"], ["week", "Week"], ["log", "Log"], ["team", "Team"], ["me", "Me"]] as const;
export function Shell({ page, children }: { page: string; children: ReactNode }) {
  const { me, data, demo } = useStore();
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-rule px-6 py-7 md:flex">
        <div className="num text-[44px]">70.3</div>
        <Label className="mt-1">Calgary · 25 Jul 2027</Label>
        <nav className="mt-10 flex flex-col" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
              className={`hair flex min-h-12 items-center justify-between text-left font-mono text-[13px] uppercase tracking-[.08em] ${page === id ? "text-ink" : "text-ink3 hover:text-ink"}`}>
              {label}{page === id && <span className="size-1.5 rounded-full bg-signal" />}
            </button>
          ))}
        </nav>
        <div className="mt-auto startline pt-3">
          <Label>Bib {BIB[me]} · {me}</Label>
          <div className="mt-2 flex gap-6 font-mono text-[13px] tab"><span><b className="font-medium">{daysToRace()}</b> <span className="text-ink3">days</span></span><span><b className="font-medium">{streak(data, me)}</b> <span className="text-ink3">streak</span></span></div>
          {demo && <Label className="mt-4 !text-signal">Demo · fake data</Label>}
        </div>
      </aside>

      <main className="mx-auto w-full max-w-[1100px] px-5 pb-28 pt-safe md:px-12 md:pb-16">
        {demo && <Label className="pt-3 !text-signal md:hidden">Demo · fake data · nothing saved online</Label>}
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper pb-safe md:hidden" aria-label="Sections">
        <div className="mx-auto flex max-w-lg">
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
              className={`relative flex min-h-14 flex-1 items-center justify-center font-mono text-[11px] font-medium uppercase tracking-[.1em] ${page === id ? "text-ink" : "text-ink3"}`}>
              {page === id && <span className="absolute top-0 h-[2px] w-8 bg-signal" />}{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
