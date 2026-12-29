// Private training calendar (ICS) for one person: GET /functions/v1/calendar?k=<calendar key>
// The key is made in the site's Settings > Calendar. The feed is the shared plan (plan.json)
// with that person's adjustments (public.plan_adjustments) and their session times applied.
// Deployed with verify_jwt off, because calendar apps can't send a login; the key is the check.

const SITE = "https://theindiancuber.github.io/ironman-703-plan/";
const DB = "https://cjuligwzksalxggugdew.supabase.co";
const PUB = "sb_publishable_0e3ijtb2L7diJ0v0r_fRnw_r6H6iQ-5"; // publishable, same as the site's
const DOW = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const TZ = "America/Toronto";

type Session = { sid: string; sport: string; t: string; h?: string; min: number; items?: [string, string][]; minimum?: string; mid?: boolean; race?: boolean; adj?: string };
type Day = { date: string; week: number | null; sessions: Session[] };
type Adj = { id: string; date: string; sid: string; action: "change" | "skip" | "add"; sport?: string; t?: string; h?: string; min?: number; items?: [string, string][]; minimum?: string; note?: string };

let planCache: { at: number; days: Day[] } | null = null;
async function plan(): Promise<Day[]> {
  if (planCache && Date.now() - planCache.at < 30 * 60e3) return planCache.days;
  const r = await fetch(SITE + "plan.json");
  if (!r.ok) throw new Error("plan " + r.status);
  const j = await r.json();
  planCache = { at: Date.now(), days: j.days };
  return j.days;
}

function apply(days: Day[], adjs: Adj[]): Map<string, Day> {
  const m = new Map<string, Day>();
  for (const d of days) m.set(d.date, { ...d, sessions: d.sessions.map((s) => ({ ...s })) });
  for (const a of adjs) {
    const d = m.get(a.date) ?? { date: a.date, week: null, sessions: [] };
    const why = a.note ? `Adjusted for you: ${a.note}` : "Adjusted for you.";
    const pick = <T>(v: T | null | undefined, f: T) => (v === null || v === undefined ? f : v);
    if (a.action === "skip") d.sessions = d.sessions.filter((s) => s.sid !== a.sid);
    else if (a.action === "add") d.sessions.push({ sid: a.sid, sport: a.sport ?? "other", t: a.t ?? "Extra session", h: a.h ?? "", min: a.min ?? 0, items: a.items ?? [], minimum: a.minimum ?? "", adj: why });
    else d.sessions = d.sessions.map((s) => s.sid !== a.sid ? s : { ...s, sport: pick(a.sport, s.sport), t: pick(a.t, s.t), h: pick(a.h, a.min ? `${a.min} min` : s.h), min: pick(a.min, s.min), items: pick(a.items, s.items), minimum: pick(a.minimum, s.minimum), adj: why });
    m.set(a.date, d);
  }
  return m;
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const torontoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()); // YYYY-MM-DD
const dow = (date: string) => (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7;
// Local wall-clock time + minutes, as an ICS local date-time (no time zone maths needed).
function local(date: string, hhmm: string, plusMin = 0) {
  const [h, mi] = hhmm.split(":").map(Number);
  const d = new Date(date + "T00:00:00Z");
  d.setUTCMinutes(h * 60 + mi + plusMin);
  return `${ymd(d).replaceAll("-", "")}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`;
}
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function fold(line: string) {
  const out: string[] = [];
  const enc = new TextEncoder();
  let cur = "";
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ch; } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}
const SPORT: Record<string, string> = { swim: "Swim", bike: "Bike", run: "Run", strength: "Strength", other: "Session" };

const VTIMEZONE = [
  "BEGIN:VTIMEZONE", "TZID:America/Toronto",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
  "END:VTIMEZONE",
];

Deno.serve(async (req) => {
  const k = new URL(req.url).searchParams.get("k") ?? "";
  if (!/^[0-9a-f]{48}$/.test(k)) return new Response("Not found", { status: 404 });
  const r = await fetch(`${DB}/rest/v1/rpc/calendar_data`, {
    method: "POST",
    headers: { apikey: PUB, Authorization: `Bearer ${PUB}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_key: k }),
  });
  if (!r.ok) return new Response("Not found", { status: 404 });
  const me = await r.json() as { person: string; times: Record<string, string>; level: string; adjustments: Adj[] };
  let days: Map<string, Day>;
  try { days = apply(await plan(), me.adjustments ?? []); } catch { return new Response("Plan unavailable, try again later", { status: 503 }); }

  const from = (() => { const d = new Date(torontoToday() + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - 14); return ymd(d); })();
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ironman-703-plan//calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:70.3 training (${me.person})`, `X-WR-TIMEZONE:${TZ}`, "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H", ...VTIMEZONE];

  for (const d of [...days.values()].sort((a, b) => a.date.localeCompare(b.date))) {
    if (d.date < from) continue;
    let offset = 0;
    for (const s of d.sessions) {
      if (s.sport === "other" && !s.race) continue;
      const start = s.race ? "06:30" : (me.times?.[DOW[dow(d.date)]] ?? "18:30");
      const mins = s.race ? 510 : Math.max(s.min || 0, 20);
      const bonus = s.mid && me.level !== "middle";
      const desc = [s.h, s.adj ?? "", ...(s.items ?? []).map(([a, b]) => `${a}: ${b}`),
        s.minimum ? `Short on time? ${s.minimum}` : "", bonus ? "Bonus session on your plan." : "", `${SITE}#/today?d=${d.date}`].filter(Boolean).join("\n");
      lines.push("BEGIN:VEVENT",
        `UID:${me.person.toLowerCase()}-${d.date}-${s.sid}@ironman-703-plan`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=${TZ}:${local(d.date, start, offset)}`,
        `DTEND;TZID=${TZ}:${local(d.date, start, offset + mins)}`,
        `SUMMARY:${esc(`${s.race ? "" : SPORT[s.sport] + ": "}${s.t}${bonus ? " (bonus)" : ""}`)}`,
        `DESCRIPTION:${esc(desc)}`,
        `URL:${SITE}#/today?d=${d.date}`,
        "TRANSP:OPAQUE", "END:VEVENT");
      offset += mins + 15;
    }
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=900" },
  });
});
