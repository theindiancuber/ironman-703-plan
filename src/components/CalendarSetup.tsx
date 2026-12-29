import { useEffect, useState } from "react";
import { sb } from "../lib/supabase";
import { btnPrimary, btnSecondary, toast } from "./ui";

const FEED = "https://cjuligwzksalxggugdew.supabase.co/functions/v1/calendar?k=";
const DAYS = [["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"]] as const;

/** A private calendar link with your sessions (adjustments included), and the time each day's session starts. */
export function CalendarSetup({ demo }: { demo: boolean }) {
  const [times, setTimes] = useState<Record<string, string>>({});
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!demo) sb.rpc("my_calendar_times").then(({ data }) => data && setTimes(data as Record<string, string>)); }, [demo]);
  async function saveTime(k: string, v: string) {
    setTimes((t) => ({ ...t, [k]: v }));
    if (demo || !/^\d\d:\d\d$/.test(v)) return;
    const { error } = await sb.rpc("set_calendar_times", { p_times: { [k]: v } });
    if (error) toast("Couldn't save that time.", error.message);
  }
  async function make() {
    if (demo) { toast("Not in the demo."); return; }
    setBusy(true);
    const { data, error } = await sb.rpc("create_calendar_key");
    setBusy(false);
    if (error || typeof data !== "string") { toast("Couldn't make the link.", error?.message); return; }
    setLink(FEED + data);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link); toast("Copied.", "Now add it in Google Calendar."); }
    catch { toast("Couldn't copy.", "Press and hold the link below, then Copy."); }
  }
  return (
    <div className="py-1">
      <p className="text-[15px] text-ink2">Your sessions in your own calendar, with your adjustments. Google Calendar checks the link a few times a day, so changes show up by themselves.</p>
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
        {DAYS.map(([k, n]) => (
          <label key={k} className="block"><span className="label block">{n}</span>
            <input type="time" value={times[k] ?? ""} onChange={(e) => saveTime(k, e.target.value)} className="w-full border-0 border-b border-ink2 min-h-11 bg-transparent py-2 text-[17px] outline-none focus:border-ink focus:border-b-2" /></label>
        ))}
      </div>
      <ol className="mt-5 list-decimal space-y-1 pl-5 text-[15px] text-ink2">
        <li>Tap <b className="font-medium text-ink">Make my calendar link</b>, then <b className="font-medium text-ink">Copy</b>.</li>
        <li>On a computer, open Google Calendar. Next to <b className="font-medium text-ink">Other calendars</b>, tap +, then <b className="font-medium text-ink">From URL</b>, paste, and tap Add calendar.</li>
      </ol>
      <p className="mt-2 text-[13px] text-ink2">Keep the link private: anyone with it can see your sessions. Making a new one stops the old one.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        {!link && <button onClick={make} disabled={busy} className={btnPrimary}>{busy ? "Making it…" : "Make my calendar link"}</button>}
        {link && <button onClick={copy} className={btnPrimary}>Copy</button>}
        {link && <button onClick={make} disabled={busy} className={btnSecondary}>Make a new one</button>}
      </div>
      {link && <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="mt-4 w-full rounded-[14px] border border-rule bg-sheet p-3 text-[13px] text-ink2" />}
    </div>
  );
}
