import { useEffect, useState } from "react";
export type Route = { page: string; q: URLSearchParams };
const parse = (): Route => {
  const [p, qs] = location.hash.replace(/^#\/?/, "").split("?");
  return { page: p || "today", q: new URLSearchParams(qs) };
};
export function useRoute() {
  const [r, setR] = useState(parse);
  useEffect(() => { const f = () => { setR(parse()); window.scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return r;
}
export const go = (page: string, q?: Record<string, string>) => { location.hash = `/${page}${q ? "?" + new URLSearchParams(q) : ""}`; };
