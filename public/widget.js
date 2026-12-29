// 70.3 Calgary: Home Screen widget for Scriptable (iPhone).
// The script you paste into Scriptable is a short loader from the site's settings page.
// It downloads this file each run, so changes here reach the widget without re-pasting.
// Reads: plan.json (public, the same plan as the site) and widget_summary (your logs, by widget key).

const SITE = "https://theindiancuber.github.io/ironman-703-plan/";
const DB = "https://cjuligwzksalxggugdew.supabase.co";
const PUB = "sb_publishable_0e3ijtb2L7diJ0v0r_fRnw_r6H6iQ-5"; // publishable, same as the site's
const RACE = "2027-07-25";

const C = {
  paper: Color.dynamic(new Color("#F1EEE8"), new Color("#0B0B0A")),
  ink: Color.dynamic(new Color("#12110F"), new Color("#EEE9E0")),
  ink2: Color.dynamic(new Color("#57524A"), new Color("#A39C90")),
  ink3: Color.dynamic(new Color("#57524A"), new Color("#A39C90")), // same as ink2: the faint grey failed contrast
  rule: Color.dynamic(new Color("#8A8479"), new Color("#67635A")),
  signal: Color.dynamic(new Color("#C9410B"), new Color("#FF6A33")),
  good: Color.dynamic(new Color("#237A38"), new Color("#69E060")),
};
const num = (n) => { try { return new Font("AvenirNextCondensed-Heavy", n); } catch (e) { return Font.heavySystemFont(n); } };
const label = (n = 10) => Font.semiboldSystemFont(n);

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const P = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = P(s); d.setDate(d.getDate() + n); return ymd(d); };
const mondayOf = (s) => { const d = P(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
const required = (s, lv) => !s.race && s.sport !== "other" && (!s.mid || lv === "middle");
const mins = (m) => (m >= 90 ? `${Math.round(m / 6) / 10} h` : `${m} min`);

// Small file cache, so the widget still shows something offline.
function store() {
  const ic = (module.filename || "").includes("Mobile Documents");
  const fm = ic ? FileManager.iCloud() : FileManager.local();
  const p = (n) => fm.joinPath(fm.documentsDirectory(), `ironman703-${n}.json`);
  return {
    get(n) { try { const f = p(n); if (!fm.fileExists(f)) return null; return JSON.parse(fm.readString(f)); } catch (e) { return null; } },
    set(n, v) { try { fm.writeString(p(n), JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };
}

async function getPlan(st) {
  const cached = st.get("plan");
  if (cached && cached.at === ymd(new Date())) return cached.plan;
  try {
    const plan = await new Request(SITE + "plan.json").loadJSON();
    if (plan && plan.days) { st.set("plan", { at: ymd(new Date()), plan }); return plan; }
  } catch (e) { /* fall back */ }
  return cached ? cached.plan : null;
}

async function getSummary(st, key) {
  try {
    const r = new Request(DB + "/rest/v1/rpc/widget_summary");
    r.method = "POST";
    r.headers = { apikey: PUB, Authorization: `Bearer ${PUB}`, "Content-Type": "application/json" };
    r.body = JSON.stringify({ p_key: key });
    const j = await r.loadJSON();
    if (r.response && r.response.statusCode >= 400) {
      if (String(j && j.message).includes("Unknown widget key")) return { bad: true };
      throw new Error("server");
    }
    st.set("summary", j);
    return j;
  } catch (e) {
    return st.get("summary");
  }
}

// What the widget shows, worked out the same way as the site (src/lib/stats.ts).
// tests/widget.test.js runs this against the site's own numbers, so the two cannot drift apart.
function model(plan, sum, t) {
  const lv = (sum && sum.level) || "lean";
  const byDate = {};
  for (const d of plan.days) byDate[d.date] = d;
  // Personal adjustments (plan_adjustments) on top of the shared plan.
  for (const a of (sum && sum.adjustments) || []) {
    const base = byDate[a.date] || { date: a.date, week: null, sessions: [] };
    let ss = base.sessions.map((x) => ({ ...x }));
    if (a.action === "skip") ss = ss.filter((x) => x.sid !== a.sid);
    else if (a.action === "add") ss.push({ sid: a.sid, sport: a.sport || "other", t: a.t || "Extra session", min: a.min || 0 });
    else ss = ss.map((x) => x.sid !== a.sid ? x : { ...x, sport: a.sport || x.sport, t: a.t || x.t, min: a.min == null ? x.min : a.min });
    byDate[a.date] = { ...base, sessions: ss };
  }
  const mon = mondayOf(t);
  const week = [];
  for (let i = 0; i < 7; i++) { const x = addDays(mon, i); week.push({ date: x, d: byDate[x] }); }
  const holiday = week.some(({ d }) => d && (d.holiday === true || d.week === 2 || d.week === 3));

  // One entry per real workout: Garmin's copy of a session already logged by hand is dropped.
  let logs = ((sum && sum.logs) || []).filter((w) => w.status !== "skipped" && w.date >= mon && w.date <= addDays(mon, 6)).map((w) => ({ ...w }));
  const manual = logs.filter((w) => w.source !== "garmin");
  const usedManual = new Set();
  logs = logs.filter((g) => {
    if (g.source !== "garmin" || g.sid) return true;
    const m = manual.find((x) => !usedManual.has(x) && x.date === g.date && x.sport === g.sport);
    if (!m) return true;
    usedManual.add(m); m.source = "garmin"; // keep the tick, remember Garmin sent it
    return false;
  });
  // A session logged on its own day, or a workout from another day this week that counts for it.
  const direct = (date, sid) => logs.find((w) => w.date === date && w.sid === sid && !w.moved);
  const planned = (w) => w.sid && w.sid !== "extra" && byDate[w.date] && byDate[w.date].sessions.some((s) => s.sid === w.sid);
  const credit = {};
  for (const w of logs.filter((x) => x.sid !== "extra" && !planned(x)).sort((a, b) => (a.date < b.date ? -1 : 1))) {
    for (const { date, d } of week) {
      if (date > t || !d) continue;
      const s = d.sessions.find((o) => o.sport === w.sport && required(o, lv) && !direct(date, o.sid) && !credit[date + "|" + o.sid]);
      if (s) { credit[date + "|" + s.sid] = w; w.moved = true; break; }
    }
  }
  const logOf = (date, sid) => direct(date, sid) || credit[date + "|" + sid];
  const done = (date, sid) => !!logOf(date, sid);
  const fromGarmin = (date, sid) => { const w = logOf(date, sid); return !!w && w.source === "garmin"; };

  const td = byDate[t];
  const shown = (s) => s.sport !== "other" || s.race;
  const today = td ? td.sessions.filter(shown).map((s) => ({ t: s.t, min: s.min, sport: s.sport, done: done(t, s.sid), garmin: fromGarmin(t, s.sid), bonus: !required(s, lv) && !s.race })) : [];
  const days = [];
  let plan_n = 0, done_n = 0, part_n = 0;
  for (const { date: x, d } of week) {
    const req = d ? d.sessions.filter((s) => required(s, lv)) : [];
    for (const s of req) {
      plan_n++;
      const w = logOf(x, s.sid);
      // In a holiday week the minimum version counts in full; otherwise part done is half.
      if (w) { if (w.status === "partial" && !holiday) part_n++; else done_n++; }
    }
    const any = d ? d.sessions.some((s) => done(x, s.sid)) : false;
    const all = req.length > 0 && req.every((s) => done(x, s.sid));
    const ss = d ? d.sessions.filter(shown).map((s) => ({ t: s.t, min: s.min, done: done(x, s.sid), bonus: !required(s, lv) && !s.race })) : [];
    days.push({ date: x, rest: req.length === 0, done: all, part: any && !all, today: x === t, past: x < t, ss });
  }
  const wk = td ? td.week : (plan.days.find((d) => d.date >= mon) || {}).week;
  const left = Math.max(0, Math.round((P(RACE) - P(t)) / 864e5));
  return { today, days, plan_n, done_n, part_n, week: wk, left, flex: holiday };
}

function text(stack, s, font, color, lines = 1) {
  const x = stack.addText(s); x.font = font; x.textColor = color; x.lineLimit = lines; x.minimumScaleFactor = 0.7; return x;
}

function dots(stack, days, size) {
  const row = stack.addStack(); row.spacing = Math.round(size * 0.55); row.centerAlignContent();
  for (const d of days) {
    const dot = row.addStack(); dot.size = new Size(size, size); dot.cornerRadius = size / 2;
    if (d.done) dot.backgroundColor = C.ink;
    else if (d.part) dot.backgroundColor = C.ink3;
    else { dot.borderWidth = 1.5; dot.borderColor = d.rest ? C.rule : C.ink3; }
    if (d.today) { dot.borderWidth = 2; dot.borderColor = C.signal; }
  }
}

function sessionLine(stack, s, size) {
  const row = stack.addStack(); row.centerAlignContent(); row.spacing = 5;
  if (s.done) {
    const ck = SFSymbol.named("checkmark.circle.fill"); ck.applyFont(Font.systemFont(size));
    const im = row.addImage(ck.image); im.imageSize = new Size(size, size); im.tintColor = C.good;
  }
  text(row, s.t, Font.mediumSystemFont(size), s.done ? C.ink2 : C.ink);
  if (!s.done && s.min) text(row, mins(s.min), Font.systemFont(size - 2), C.ink3);
  if (s.bonus && !s.done) text(row, "bonus", Font.systemFont(size - 2), C.ink3);
}

function build(fam, m, sum, err) {
  const w = new ListWidget();
  w.backgroundColor = C.paper;
  w.url = SITE;
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  if (fam === "accessoryRectangular" || fam === "accessoryInline" || fam === "accessoryCircular") {
    if (!m) { text(w, err || "70.3", label(12), Color.white()); return w; }
    const first = m.today[0];
    if (fam === "accessoryCircular") { text(w, String(m.left), num(20), Color.white()); text(w, "days", label(9), Color.white()); return w; }
    if (fam === "accessoryInline") { text(w, `${m.left} days · ${m.done_n}/${m.plan_n} this week`, label(12), Color.white()); return w; }
    text(w, `${m.left} DAYS TO CALGARY`, label(11), Color.white());
    text(w, first ? `${first.done ? "✓ " : ""}${first.t}` : "Rest day", Font.semiboldSystemFont(14), Color.white());
    text(w, `${m.done_n} of ${m.plan_n} done this week${m.flex ? " · holiday" : ""}`, Font.systemFont(12), Color.white());
    return w;
  }

  if (!m) {
    text(w, "70.3 CALGARY", label(), C.ink3); w.addSpacer(6);
    text(w, err || "Couldn't load the plan. It retries every 30 min.", Font.systemFont(13), C.ink, 4);
    return w;
  }

  const big = fam === "medium" || fam === "large";
  w.setPadding(14, 16, 14, 16);
  if (!big) {
    text(w, "70.3 CALGARY", label(), C.ink3);
    text(w, String(m.left), num(44), C.ink);
    text(w, "days to go", label(10), C.ink3);
    w.addSpacer();
    if (m.today.length) for (const s of m.today.slice(0, 2)) sessionLine(w, s, 13);
    else text(w, "Rest day", Font.mediumSystemFont(13), C.ink2);
    w.addSpacer(6);
    dots(w, m.days, 9);
    return w;
  }

  if (fam === "large") {
    const top = w.addStack(); top.bottomAlignContent();
    const l = top.addStack(); l.layoutVertically();
    text(l, "70.3 CALGARY", label(), C.ink3);
    text(l, String(m.left), num(64), C.ink);
    text(l, "days to go", label(11), C.ink3);
    top.addSpacer();
    text(top, `Week ${m.week} · ${m.done_n} of ${m.plan_n}${m.flex ? " · holiday" : ""}`, Font.mediumSystemFont(13), C.ink2);
    w.addSpacer(10);
    const DOW = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
    m.days.forEach((d, i) => {
      const row = w.addStack(); row.centerAlignContent(); row.spacing = 8;
      const dl = row.addStack(); dl.size = new Size(34, 0);
      text(dl, DOW[i], label(11), d.today ? C.signal : C.ink3);
      const s = d.ss[0];
      if (!s) text(row, "Rest", Font.systemFont(14), C.ink3);
      else {
        text(row, s.t, d.today ? Font.semiboldSystemFont(14) : Font.systemFont(14), s.done ? C.ink2 : C.ink);
        if (s.min && !s.done) text(row, mins(s.min), Font.systemFont(12), C.ink3);
      }
      row.addSpacer();
      if (s && s.done) {
        const ck = SFSymbol.named("checkmark.circle.fill"); ck.applyFont(Font.systemFont(15));
        const im = row.addImage(ck.image); im.imageSize = new Size(15, 15); im.tintColor = C.good;
      } else if (s && d.past && !s.bonus && !m.flex) text(row, "open", Font.systemFont(11), C.ink2);
      w.addSpacer(6);
    });
    w.addSpacer();
    if (sum && sum.last_garmin) {
      const g = new Date(sum.last_garmin);
      text(w, `Garmin last sent a workout ${g.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`, Font.systemFont(10), C.ink3);
    }
    return w;
  }

  // medium
  const top = w.addStack(); top.topAlignContent();
  const l = top.addStack(); l.layoutVertically();
  text(l, "70.3 CALGARY", label(), C.ink3);
  text(l, String(m.left), num(52), C.ink);
  text(l, "days to go", label(10), C.ink3);
  top.addSpacer(16);
  const r = top.addStack(); r.layoutVertically();
  text(r, "TODAY", label(), m.today.some((s) => !s.done) ? C.signal : C.ink3);
  r.addSpacer(4);
  if (m.today.length) for (const s of m.today.slice(0, 2)) { sessionLine(r, s, 15); r.addSpacer(3); }
  else text(r, "Rest day", Font.mediumSystemFont(15), C.ink2);
  top.addSpacer();
  w.addSpacer();
  const b = w.addStack(); b.centerAlignContent();
  dots(b, m.days, 10);
  b.addSpacer();
  text(b, `Week ${m.week} · ${m.done_n} of ${m.plan_n}${m.flex ? " · holiday" : ""}`, Font.mediumSystemFont(12), C.ink2);
  return w;
}

module.exports = async function run(key) {
  const st = store();
  const t = ymd(new Date());
  const [plan, sum] = await Promise.all([getPlan(st), getSummary(st, key)]);
  let err = null, m = null;
  if (sum && sum.bad) err = "This widget key was replaced. Copy the widget again from the site's settings page.";
  else if (plan) m = model(plan, sum, t);
  const fam = config.widgetFamily || "medium";
  const w = build(fam, m, sum, err);
  if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(w);
  else await w.presentMedium();
  Script.complete();
};
module.exports.model = model; // for tests
