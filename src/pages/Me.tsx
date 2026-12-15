import { useEffect, useState } from "react";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useStore } from "../lib/store";
import { LEVELS, PHASES, type Level } from "../lib/plan";
import { levelOf } from "../lib/stats";
import { Avatar, Card, SectionTitle, toast } from "../components/ui";
import { resetDemo } from "../lib/demo";

type Theme = "auto" | "dark" | "light";
export const applyTheme = (t: Theme) => {
  const dark = t === "dark" || (t === "auto" && !matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name=theme-color]')?.setAttribute("content", dark ? "#07131C" : "#F1F5F8");
};
export const savedTheme = (): Theme => (localStorage.getItem("theme") as Theme) || "auto";

export function Me() {
  const { me, data, backend, reload, signOut, demo } = useStore();
  const lv = levelOf(data, me);
  const [theme, setTheme] = useState<Theme>(savedTheme);
  useEffect(() => { localStorage.setItem("theme", theme); applyTheme(theme); }, [theme]);
  async function setLevel(l: Level) { await backend.saveLevel(l); await reload(); toast(`Plan set to ${l === "lean" ? "Lean" : "Middle"}`); }
  const opt = (on: boolean) => `flex-1 rounded-2xl border p-4 text-left transition ${on ? "border-sun bg-sun/10" : "border-line bg-card"}`;
  return (
    <>
      <div className="mt-6 flex items-center gap-4 md:mt-10"><Avatar p={me} size={64} /><div><h1 className="font-display text-5xl font-extrabold uppercase leading-none">{me}</h1><p className="text-mute">Your settings</p></div></div>

      <SectionTitle>Your plan</SectionTitle>
      <div className="flex flex-col gap-3 sm:flex-row">
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <button key={l} onClick={() => setLevel(l)} className={opt(lv === l)} aria-pressed={lv === l}>
            <div className="font-display text-2xl font-bold uppercase">{l === "lean" ? "Lean" : "Middle"}</div>
            <div className="font-semibold">{LEVELS[l].n}</div><div className="text-sm text-mute">{LEVELS[l].d}</div>
          </button>
        ))}
      </div>

      <SectionTitle>Look</SectionTitle>
      <div className="flex gap-2">
        {([["auto", "Auto", Monitor], ["dark", "Dark", Moon], ["light", "Light", Sun]] as const).map(([v, l, I]) => (
          <button key={v} onClick={() => setTheme(v)} className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border font-semibold ${theme === v ? "border-sun bg-sun/10" : "border-line bg-card text-mute"}`}><I size={18} />{l}</button>
        ))}
      </div>

      <SectionTitle>Put it on your phone</SectionTitle>
      <Card className="space-y-2 text-mute">
        <p><b className="text-ink">iPhone:</b> open in Safari → Share → <b className="text-ink">Add to Home Screen</b>.</p>
        <p><b className="text-ink">Android:</b> open in Chrome → ⋮ menu → <b className="text-ink">Add to Home screen</b>.</p>
        <p className="text-sm">It opens full-screen like an app.</p>
      </Card>

      <SectionTitle>The season</SectionTitle>
      <div className="space-y-2">{PHASES.map((p) => <Card key={p.n} className="!p-4"><div className="flex items-baseline justify-between"><b className="font-display text-xl uppercase">{p.n}</b><span className="text-sm text-mute">Weeks {p.a}–{p.b}</span></div><p className="text-sm text-mute">{p.f}</p></Card>)}</div>

      <SectionTitle>Coming next</SectionTitle>
      <Card className="text-mute"><ul className="list-inside list-disc space-y-1"><li>Strava auto-import (Apple Watch and Amazfit through Strava)</li><li>Lifetime journeys, badges and personal bests</li><li>Nightly Claude coach that suggests plan changes</li></ul></Card>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {demo && <button onClick={() => { resetDemo(); location.reload(); }} className="min-h-12 flex-1 rounded-2xl border border-line font-semibold">Reset demo data</button>}
        <button onClick={signOut} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-line font-semibold text-bad"><LogOut size={18} />Sign out</button>
      </div>
    </>
  );
}
