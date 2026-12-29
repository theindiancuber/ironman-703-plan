export const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// ?demo&today=YYYY-MM-DD overrides the date, in the demo only.
// Guarded so the plan can also be loaded at build time (vite.config.ts), where there's no browser.
const qs = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
const isDemo = import.meta.env?.VITE_DEMO === "1" || qs.has("demo");
export const P = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
/** A real calendar date written YYYY-MM-DD. */
export const isDate = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d\d-\d\d$/.test(s) && ymd(P(s)) === s;
// The demo pretends it's mid-January so there's some history to look at. The live site always uses the real date.
let forced: string | null = isDemo ? (qs.get("today") ?? "2027-01-20") : null;
export const today = () => (isDate(forced) ? forced : ymd(new Date()));
/** Tests only: pin the date. */
export const setTodayForTests = (s: string | null) => { forced = s; };
export const addDays = (s: string, n: number) => {
  const d = P(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const diff = (a: string, b: string) => Math.round((P(b).getTime() - P(a).getTime()) / 864e5);
export const fmt = (s: string, o: Intl.DateTimeFormatOptions) => P(s).toLocaleDateString(undefined, o);
export const mondayOf = (s: string) => {
  const d = P(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return ymd(d);
};
export const dur = (m: number) => (m >= 90 ? `${Math.round(m / 6) / 10} hrs` : `${m} min`);
export const hms = (s: number) => {
  const mins = Math.round(s / 60), h = Math.floor(mins / 60);
  return h ? `${h}h ${pad(mins % 60)}m` : `${mins} min`;
};
