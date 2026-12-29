import { useEffect, useState } from "react";
import { useStore } from "../lib/store";
import { LEVELS, PHASES, type Level } from "../lib/plan";
import { levelOf } from "../lib/stats";
import { Bib, Label, Section, btnSecondary, toast } from "../components/ui";
import { resetDemo } from "../lib/demo";
import { WidgetSetup } from "../components/WidgetSetup";
import { PasswordSetup } from "../components/PasswordSetup";
import { CalendarSetup } from "../components/CalendarSetup";
import { sb } from "../lib/supabase";

type Theme = "auto" | "dark" | "light";
export const applyTheme = (t: Theme) => {
  const dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", dark ? "#11100E" : "#F2EDE4");
};
export const savedTheme = (): Theme => { try { return (localStorage.getItem("theme") as Theme) || "auto"; } catch { return "auto"; } };

export function Me() {
  const { me, data, backend, reload, signOut, demo } = useStore();
  const lv = levelOf(data, me);
  const [email, setEmail] = useState("");
  useEffect(() => { if (!demo) sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, [demo]);
  const [theme, setTheme] = useState<Theme>(savedTheme);
  useEffect(() => { try { localStorage.setItem("theme", theme); } catch { /* ignore */ } applyTheme(theme); }, [theme]);
  async function setLevel(l: Level) { await backend.saveLevel(l); await reload(); toast(`Plan set to ${l === "lean" ? "Lean" : "Middle"}.`); }
  const row = (on: boolean) => `hair grid w-full grid-cols-[1fr_auto] items-center gap-4 py-4 text-left ${on ? "" : "text-ink2 hover:text-ink"}`;
  const mark = (on: boolean) => <span className={`grid size-5 place-items-center rounded-full border ${on ? "border-signal" : "border-rule"}`}>{on && <span className="size-2.5 rounded-full bg-signal" />}</span>;
  return (
    <>
      <header className="pt-6 md:pt-12"><Label>Settings</Label><h1 className="serif mt-2 text-[64px] md:text-[88px]">{me}.</h1></header>
      <div className="mt-6 max-w-sm"><Bib p={me} you /></div>

      <Section title="Your plan">
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <button key={l} onClick={() => setLevel(l)} aria-pressed={lv === l} className={row(lv === l)}>
            <div><div className="font-serif text-[28px] leading-tight text-ink">{l === "lean" ? "Lean" : "Middle"} <span className="text-ink3">· {LEVELS[l].n}</span></div><div className="text-[15px]">{LEVELS[l].d}</div></div>{mark(lv === l)}
          </button>
        ))}
      </Section>

      <Section title="Appearance">
        {([["auto", "Match my device"], ["light", "Paper"], ["dark", "Night"]] as const).map(([v, l]) => (
          <button key={v} onClick={() => setTheme(v)} aria-pressed={theme === v} className={row(theme === v)}><span className="font-serif text-[24px] text-ink">{l}</span>{mark(theme === v)}</button>
        ))}
      </Section>

      <Section title="On your phone">
        <dl>
          <div className="hair grid gap-1 py-3 sm:grid-cols-[160px_1fr]"><dt className="label">iPhone</dt><dd>Open in Safari, tap Share, then <b className="font-medium">Add to Home Screen</b>.</dd></div>
          <div className="hair grid gap-1 py-3 sm:grid-cols-[160px_1fr]"><dt className="label">Android</dt><dd>Open in Chrome, tap the ⋮ menu, then <b className="font-medium">Add to Home screen</b>.</dd></div>
        </dl>
      </Section>

      <Section title="Sign-in">
        <PasswordSetup demo={demo} email={email} />
      </Section>

      <Section title="Calendar">
        <CalendarSetup demo={demo} />
      </Section>

      <Section title="Home Screen widget">
        <WidgetSetup demo={demo} />
      </Section>

      <Section title="The season">
        {PHASES.map((p) => <div key={p.n} className="hair grid gap-1 py-3 sm:grid-cols-[160px_1fr]"><dt className="label">Wk {p.a}–{p.b} · {p.n}</dt><dd>{p.f}</dd></div>)}
      </Section>

      <Section title="Coming next">
        <ol className="font-serif text-[24px] leading-snug">
          <li className="hair py-2">Strava import, with Apple Watch and Amazfit coming in through Strava.</li>
          <li className="hair py-2">Lifetime journeys, badges and personal bests.</li>
          <li className="hair py-2">A nightly Claude coach that suggests changes to the plan.</li>
        </ol>
      </Section>

      <div className="mt-12 flex flex-wrap gap-3">
        {demo && <button onClick={() => { resetDemo(); location.reload(); }} className={btnSecondary}>Reset demo data</button>}
        <button onClick={signOut} className={`${btnSecondary} !border-run text-run`}>Sign out</button>
      </div>
    </>
  );
}
