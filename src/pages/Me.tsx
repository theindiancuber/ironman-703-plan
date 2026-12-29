import { useEffect, useState } from "react";
import { useStore } from "../lib/store";
import { LEVELS, type Level } from "../lib/plan";
import { levelOf } from "../lib/stats";
import { Label, Section, Tag, btnSecondary, toast } from "../components/ui";
import { resetDemo } from "../lib/demo";
import { WidgetSetup } from "../components/WidgetSetup";
import { PasswordSetup } from "../components/PasswordSetup";
import { CalendarSetup } from "../components/CalendarSetup";
import { sb } from "../lib/supabase";

type Theme = "auto" | "dark" | "light";
export const applyTheme = (t: Theme) => {
  const dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelectorAll("meta[name=theme-color]").forEach((m) => { m.removeAttribute("media"); m.setAttribute("content", dark ? "#0B0B0A" : "#F1EEE8"); });
};
export const savedTheme = (): Theme => { try { return (localStorage.getItem("theme") as Theme) || "auto"; } catch { return "auto"; } };
const standalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

export function Me() {
  const { me, data, backend, reload, signOut, demo } = useStore();
  const lv = levelOf(data, me);
  const [email, setEmail] = useState("");
  useEffect(() => { if (!demo) sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, [demo]);
  const [theme, setTheme] = useState<Theme>(savedTheme);
  useEffect(() => { try { localStorage.setItem("theme", theme); } catch { /* ignore */ } applyTheme(theme); }, [theme]);
  async function setLevel(l: Level) {
    if (l === lv) return;
    try { await backend.saveLevel(l); await reload(); toast(`Plan set to ${l === "lean" ? "Lean" : "Middle"}.`); } catch (e) { toast("Couldn't change the plan.", "Check your connection and try again."); console.error(e); }
  }
  const row = (on: boolean) => `hair grid min-h-14 w-full grid-cols-[1fr_auto] items-center gap-4 py-3 text-left first:border-t-0 ${on ? "" : "text-ink2 hover:text-ink"}`;
  const mark = (on: boolean) => <span className={`grid size-5 place-items-center rounded-full border-2 ${on ? "border-ink" : "border-miss"}`}>{on && <span className="size-2.5 rounded-full bg-ink" />}</span>;
  return (
    <>
      <header className="pt-5 md:pt-10"><Label>Settings</Label><h1 className="mt-2"><Tag p={me} /></h1></header>

      <Section title="Your plan">
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <button key={l} onClick={() => setLevel(l)} aria-pressed={lv === l} className={row(lv === l)}>
            <div><div className="font-semibold text-ink">{l === "lean" ? "Lean" : "Middle"} · {LEVELS[l].n}</div><div className="text-[15px]">{LEVELS[l].d}</div></div>{mark(lv === l)}
          </button>
        ))}
      </Section>

      <Section title="Appearance">
        {([["auto", "Match my device"], ["light", "Paper"], ["dark", "Night"]] as const).map(([v, l]) => (
          <button key={v} onClick={() => setTheme(v)} aria-pressed={theme === v} className={row(theme === v)}><span className="font-semibold text-ink">{l}</span>{mark(theme === v)}</button>
        ))}
      </Section>

      {!standalone() && (
        <Section title="On your phone">
          <dl>
            <div className="hair grid gap-1 py-3 first:border-t-0 sm:grid-cols-[160px_1fr]"><dt className="label">iPhone</dt><dd>Open in Safari, tap Share, then <b className="font-semibold">Add to Home Screen</b>.</dd></div>
            <div className="hair grid gap-1 py-3 sm:grid-cols-[160px_1fr]"><dt className="label">Android</dt><dd>Open in Chrome, tap the ⋮ menu, then <b className="font-semibold">Add to Home screen</b>.</dd></div>
          </dl>
        </Section>
      )}

      <Section title="Sign-in"><PasswordSetup demo={demo} email={email} /></Section>
      <Section title="Calendar"><CalendarSetup demo={demo} /></Section>
      <Section title="Home Screen widget"><WidgetSetup demo={demo} /></Section>

      <div className="mt-10 flex flex-wrap gap-3">
        {demo && <button onClick={() => { resetDemo(); location.reload(); }} className={btnSecondary}>Reset demo data</button>}
        <button onClick={signOut} className={btnSecondary}>Sign out</button>
      </div>
    </>
  );
}
