import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { sb, supabaseBackend } from "./lib/supabase";
import { demoBackend } from "./lib/demo";
import { StoreProvider } from "./lib/store";
import { useRoute } from "./lib/router";
import { isDate, mondayOf, today } from "./lib/dates";
import type { Person } from "./lib/types";
import { Shell } from "./components/Shell";
import { Toaster } from "./components/ui";
import { LogSheet, type LogTarget } from "./components/LogSheet";
import { Login, NotInvited } from "./pages/Login";
import { Today } from "./pages/Today";
import { Week } from "./pages/Week";
import { Log } from "./pages/Log";
import { Team } from "./pages/Team";
import { Me } from "./pages/Me";

const DEMO = import.meta.env.VITE_DEMO === "1" || new URLSearchParams(location.search).has("demo");

export default function App() {
  if (DEMO) return <Authed me="Parth" demo signOut={() => window.alert("Demo mode: nothing to sign out of.")} />;
  return <Gate />;
}

function Gate() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [me, setMe] = useState<Person | null | undefined>(undefined);
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setMe(undefined); return; }
    if (location.hash.includes("access_token")) history.replaceState(null, "", location.pathname + location.search);
    sb.rpc("my_person").then(({ data }) => setMe((data as Person | null) ?? null));
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const signOut = useCallback(() => { sb.auth.signOut(); }, []);
  if (session === undefined || (session && me === undefined)) return <Spinner />;
  if (!session) return <Login />;
  if (!me) return <NotInvited email={session.user.email ?? ""} onOut={signOut} />;
  return <Authed me={me} signOut={signOut} />;
}

function Authed({ me, demo = false, signOut }: { me: Person; demo?: boolean; signOut: () => void }) {
  const backend = useMemo(() => (demo ? demoBackend(me) : supabaseBackend(me)), [me, demo]);
  return <StoreProvider me={me} backend={backend} demo={demo} signOut={signOut}><Pages /></StoreProvider>;
}

function Pages() {
  const { page, q } = useRoute();
  const [target, setTarget] = useState<LogTarget | null>(null);
  const close = useCallback(() => setTarget(null), []);
  const qd = q.get("d"), qm = q.get("m");
  const d = isDate(qd) ? qd : today(), m = mondayOf(isDate(qm) ? qm : today());
  return (
    <Shell page={page}>
      {page === "week" ? <Week monday={m} /> : page === "log" ? <Log onLog={setTarget} /> : page === "team" ? <Team /> : page === "me" ? <Me /> : <Today date={d} onLog={setTarget} />}
      <LogSheet target={target} onClose={close} />
      <Toaster />
    </Shell>
  );
}
const Spinner = () => <div className="grid min-h-dvh place-items-center"><div className="size-10 animate-spin rounded-full border-2 border-unlit border-t-ink motion-reduce:animate-none" /></div>;
