import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Backend, Data, Person } from "./types";
import { setAdjustments } from "./plan";
import { prepare } from "./stats";

type Store = { me: Person; data: Data; backend: Backend; reload: () => Promise<void>; demo: boolean; signOut: () => void };
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ me, backend, demo, signOut, children }: { me: Person; backend: Backend; demo: boolean; signOut: () => void; children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const b = useRef(backend).current;
  const reload = useCallback(async () => {
    try { const d = await b.load(); setAdjustments(d.adjustments ?? []); setData(prepare(d)); setErr(""); } catch (e) { setErr(String((e as Error).message ?? e)); }
  }, [b]);
  useEffect(() => {
    reload();
    const off = b.subscribe(() => reload());
    const vis = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", vis);
    return () => { off(); document.removeEventListener("visibilitychange", vis); };
  }, [b, reload]);
  const value = useMemo(() => (data ? { me, data, backend: b, reload, demo, signOut } : null), [me, data, b, reload, demo, signOut]);
  if (err && !data) return <div className="grid min-h-dvh place-items-center p-8 text-center text-ink2"><div><p className="font-semibold text-ink">Couldn't load your training.</p><p className="mt-1">Check your connection, then try again.</p><button className="mt-4 min-h-11 underline underline-offset-4" onClick={reload}>Try again</button></div></div>;
  if (!value) return <div className="grid min-h-dvh place-items-center"><div className="size-10 animate-spin rounded-full border-2 border-unlit border-t-ink motion-reduce:animate-none" /></div>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
