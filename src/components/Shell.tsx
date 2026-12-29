import type { ReactNode } from "react";
import { go } from "../lib/router";
import { useStore } from "../lib/store";
import { BIB, Label } from "./ui";

const TABS = [["today", "Today"], ["week", "Week"], ["log", "Log"], ["team", "Team"], ["me", "Me"]] as const;
export function Shell({ page, children }: { page: string; children: ReactNode }) {
  const { me, demo } = useStore();
  return (
    <div className="min-h-dvh">
      {/* Laptop and tablet: one quiet top bar, with the sections on the centre line. */}
      <header className="sticky top-0 z-40 hidden border-b border-rule bg-paper md:block">
        <div className="mx-auto grid h-14 max-w-[1040px] grid-cols-[1fr_auto_1fr] items-stretch px-8">
          <button onClick={() => go("today")} className="flex items-center gap-3 justify-self-start" aria-label="70.3 Calgary: go to Today">
            <span className="num text-[24px] leading-none">70.3</span>{demo && <Label>Demo</Label>}
          </button>
          <nav className="flex" aria-label="Sections">
            {TABS.slice(0, 4).map(([id, label]) => (
              <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
                className={`relative flex items-center px-5 text-[14px] font-medium ${page === id ? "text-ink" : "text-ink2 hover:text-ink"}`}>
                {label}{page === id && <span className="absolute inset-x-5 -bottom-px h-[2px] bg-ink" />}
              </button>
            ))}
          </nav>
          <button onClick={() => go("me")} aria-current={page === "me" ? "page" : undefined} aria-label={`${me}, bib ${BIB[me]}: settings`}
            className={`relative flex items-center gap-2 justify-self-end px-1 text-[14px] font-medium ${page === "me" ? "text-ink" : "text-ink2 hover:text-ink"}`}>
            <span className="num text-[18px] leading-none">{BIB[me]}</span>{me}{page === "me" && <span className="absolute inset-x-1 -bottom-px h-[2px] bg-ink" />}
          </button>
        </div>
      </header>

      {/* One column on the centre line, on every screen size. */}
      <main className="mx-auto w-full max-w-[680px] px-5 pb-28 pt-safe md:pb-24">
        {demo && <Label className="pt-3 text-center md:hidden">Demo · made-up data</Label>}
        {children}
      </main>

      {/* Phone: tab bar at the bottom. */}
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
