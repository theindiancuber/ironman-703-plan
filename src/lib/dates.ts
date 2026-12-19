export const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// ?today=YYYY-MM-DD overrides the date (demo + testing only).
// Guarded so the plan can also be loaded at build time (vite.config.ts), where there's no browser.
const qs = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
const isDemo = import.meta.env?.VITE_DEMO === "1" || qs.has("demo");
// The demo pretends it's mid-January so there's some history to look at.
const forced = qs.get("today") ?? (isDemo ? "2027-01-20" : null);
export const today = () => (forced && /^\d{4}-\d\d-\d\d$/.test(forced) ? forced : ymd(new Date()));
export const P = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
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
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? `${h}h ${pad(m)}m` : `${m} min`;
};
