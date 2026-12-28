import { useState } from "react";
import { sb } from "../lib/supabase";
import { btnPrimary, btnSecondary, toast } from "./ui";

const BASE = "https://theindiancuber.github.io/ironman-703-plan/";

/** The short script pasted into Scriptable. It downloads public/widget.js each run, so it never needs re-pasting. */
export const loader = (key: string) => `// 70.3 Calgary widget. Paste this into Scriptable, then add a Scriptable widget and pick this script.
// It updates itself from the training site. Keep this key private: it shows your training ticks.
const KEY = "${key}";
const ic = module.filename.includes("Mobile Documents");
const fm = ic ? FileManager.iCloud() : FileManager.local();
const file = fm.joinPath(fm.documentsDirectory(), "ironman703-widget.js");
try {
  const code = await new Request("${BASE}widget.js?v=" + Date.now()).loadString();
  if (code.includes("module.exports")) fm.writeString(file, code);
} catch (e) {}
if (!fm.fileExists(file)) throw new Error("Couldn't download the widget. Check your connection and run it again.");
if (ic) await fm.downloadFileFromiCloud(file);
await importModule("ironman703-widget")(KEY);
`;

export function WidgetSetup({ demo }: { demo: boolean }) {
  const [script, setScript] = useState("");
  const [busy, setBusy] = useState(false);
  async function make() {
    if (demo) { toast("Not in the demo.", "Sign in to make your widget."); return; }
    setBusy(true);
    const { data, error } = await sb.rpc("create_widget_key");
    setBusy(false);
    if (error || typeof data !== "string") { toast("Couldn't make the widget.", error?.message); return; }
    setScript(loader(data));
  }
  async function copy() {
    try { await navigator.clipboard.writeText(script); toast("Copied.", "Now paste it into Scriptable."); }
    catch { toast("Couldn't copy.", "Press and hold the text below, then Select All and Copy."); }
  }
  return (
    <div className="hair py-4">
      <ol className="list-decimal space-y-1 pl-5 text-[15px] text-ink2">
        <li>Tap <b className="font-medium text-ink">Make my widget</b>, then <b className="font-medium text-ink">Copy</b>.</li>
        <li>In <b className="font-medium text-ink">Scriptable</b>, open your countdown script (or tap + for a new one), replace everything with the copy, and tap Done.</li>
        <li>On the Home Screen, long-press your Scriptable widget, tap <b className="font-medium text-ink">Edit Widget</b>, and pick that script.</li>
      </ol>
      <p className="mt-3 text-[15px] text-ink3">It shows days to Calgary, today's session, and your week, ticked from Garmin and from here. Making it again replaces the old one.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        {!script && <button onClick={make} disabled={busy} className={btnPrimary}>{busy ? "Making it…" : "Make my widget"}</button>}
        {script && <button onClick={copy} className={btnPrimary}>Copy</button>}
        {script && <button onClick={make} disabled={busy} className={btnSecondary}>Make a new one</button>}
      </div>
      {script && <textarea readOnly value={script} onFocus={(e) => e.currentTarget.select()} className="mt-4 h-40 w-full rounded-[14px] border border-rule bg-sheet p-3 text-[12px] text-ink2" />}
    </div>
  );
}
