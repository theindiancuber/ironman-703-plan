import { useEffect, useState } from "react";
import { useStore } from "../lib/store";
import { LEVELS, type Level } from "../lib/plan";
import { levelOf } from "../lib/stats";
import { BIB, More, PageHead, Section, btnSecondary, toast } from "../components/ui";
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
      <PageHead label={`Bib ${BIB[me]} · settings`} title={me} />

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

      {/* Set up once, then out of the way. */}
      <Section title="Set up">
        {!standalone() && (
          <More row label="Add to your Home Screen">
            <p className="text-[15px] text-ink2"><b className="font-semibold text-ink">iPhone:</b> open in Safari, tap Share, then Add to Home Screen.<br /><b className="font-semibold text-ink">Android:</b> open in Chrome, tap the ⋮ menu, then Add to Home screen.</p>
          </More>
        )}
        <More row label="Sign-in password"><PasswordSetup demo={demo} email={email} /></More>
        <More row label="Calendar"><CalendarSetup demo={demo} /></More>
        <More row label="Home Screen widget"><WidgetSetup demo={demo} /></More>
      </Section>

      <div className="mt-12 flex flex-wrap justify-center gap-3">
        {demo && <button onClick={() => { resetDemo(); location.reload(); }} className={btnSecondary}>Reset demo data</button>}
        <button onClick={signOut} className={btnSecondary}>Sign out</button>
      </div>
    </>
  );
}
