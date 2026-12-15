import type { ReactNode } from "react";
import { CalendarDays, House, ListChecks, Users, UserRound } from "lucide-react";
import { go } from "../lib/router";
import { useStore } from "../lib/store";
import { Avatar } from "./ui";
import { daysToRace, streak } from "../lib/stats";

const TABS = [
  { id: "today", label: "Today", I: House },
  { id: "week", label: "Week", I: CalendarDays },
  { id: "log", label: "Log", I: ListChecks },
  { id: "team", label: "Team", I: Users },
  { id: "me", label: "Me", I: UserRound },
];
export function Shell({ page, children }: { page: string; children: ReactNode }) {
  const { me, data, demo } = useStore();
  const st = streak(data, me);
  return (
    <div className="min-h-dvh md:flex">
      {/* Laptop: sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-card/60 p-5 md:flex lg:w-72">
        <div className="flex items-center gap-3">
          <img src="icon.svg" alt="" className="size-11 rounded-xl" />
          <div><div className="font-display text-2xl font-extrabold leading-none">70.3 CALGARY</div><div className="text-sm text-mute">Training for two</div></div>
        </div>
        <div className="hero-bg mt-6 rounded-2xl p-4 text-white">
          <div className="font-display text-5xl font-extrabold leading-none">{daysToRace()}</div>
          <div className="text-sm opacity-80">days to race day</div>
        </div>
        <nav className="mt-6 space-y-1" aria-label="Sections">
          {TABS.map(({ id, label, I }) => (
            <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left font-semibold transition ${page === id ? "bg-card2 text-ink" : "text-mute hover:bg-card2/50"}`}>
              <I size={20} className={page === id ? "text-sun" : ""} />{label}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-2xl bg-card2 p-3">
          <Avatar p={me} size={40} />
          <div className="min-w-0"><div className="font-semibold">{me}</div><div className="text-sm text-mute">🔥 {st}-day streak</div></div>
        </div>
        {demo && <div className="mt-3 rounded-xl bg-sun2/15 p-2 text-center text-xs font-semibold text-sun2">DEMO: fake data, nothing is saved online</div>}
      </aside>

      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-safe md:px-8 md:pb-12">
        {demo && <div className="mt-2 rounded-xl bg-sun2/15 p-2 text-center text-xs font-semibold text-sun2 md:hidden">DEMO: fake data, nothing is saved online</div>}
        {children}
      </main>

      {/* Phone: bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/85 pb-safe backdrop-blur-xl md:hidden" aria-label="Sections">
        <div className="mx-auto flex max-w-lg">
          {TABS.map(({ id, label, I }) => (
            <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${page === id ? "text-sun" : "text-mute"}`}>
              <I size={22} strokeWidth={page === id ? 2.6 : 2} />{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
