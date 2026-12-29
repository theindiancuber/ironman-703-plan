import { useState } from "react";
import { sb } from "../lib/supabase";
import { daysToRace } from "../lib/stats";
import { Label, btnPrimary, btnQuiet } from "../components/ui";

// A Home Screen web app on iPhone keeps its own storage, separate from Safari. An emailed link
// opens in Safari, so it signs in Safari, not the Home Screen app. A password typed here signs in
// here, and the session then stays on this device until you sign out.
const standalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

export function Login() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const clean = email.trim().toLowerCase();
  const app = standalone();
  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await sb.auth.signInWithPassword({ email: clean, password: pw });
    setBusy(false);
    if (error) setErr(/invalid/i.test(error.message) ? "That email and password don't match. No password yet? Use the link below once, then set one in Settings." : error.message);
  }
  async function send() {
    if (!clean) { setErr("Type your team email first."); return; }
    setBusy(true); setErr("");
    const { error } = await sb.auth.signInWithOtp({ email: clean, options: { emailRedirectTo: location.origin + location.pathname } });
    setBusy(false);
    if (error) setErr(/invite|signups|403|not found/i.test(error.message) ? "That email isn't on the team list." : error.message); else setSent(true);
  }
  const inp = "w-full border-0 border-b border-ink2 bg-transparent px-0 py-3 text-xl outline-none placeholder:text-miss focus:border-b-2";
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <Label className="text-center">IRONMAN 70.3 · Calgary · 25 Jul 2027</Label>
      <div className="num mt-6 text-center text-[112px]">{daysToRace()}</div>
      <h1 className="disp mt-4 text-center text-[26px]">days to go<br /><span className="text-ink2">Sign in and get moving</span></h1>
      {!sent ? (
        <form onSubmit={signIn} className="mt-10 space-y-6">
          <label className="block"><Label className="mb-1">Team email</Label><input type="email" name="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inp} /></label>
          <label className="block"><Label className="mb-1">Password</Label><input type="password" name="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={inp} /></label>
          <button disabled={busy || !pw} className={`${btnPrimary} w-full`}>{busy ? "Signing in…" : "Sign in"}</button>
          <p className="text-[15px] text-ink2">You stay signed in on this device until you sign out.</p>
          <button type="button" onClick={send} disabled={busy} className={btnQuiet}>No password yet? Email me a sign-in link</button>
        </form>
      ) : (
        <div className="mt-10 space-y-5">
          <p className="text-xl font-semibold leading-snug">Sent to {clean}. Tap the link in the email.</p>
          {app
            ? <p className="text-[15px] text-ink2">The link opens in Safari, not in this Home Screen app. Once you're in, open Settings there, set a password, then come back here and sign in with it. You only do this once.</p>
            : <p className="text-[15px] text-ink2">Not there after a minute? Check spam. Then set a password in Settings, so the Home Screen app can sign in too.</p>}
          <button type="button" onClick={() => setSent(false)} className={btnQuiet}>Back</button>
        </div>
      )}
      {err && <p className="mt-4 border-l-2 border-ink pl-3 font-medium" role="alert">{err}</p>}
    </div>
  );
}
export function NotInvited({ email, onOut }: { email: string; onOut: () => void }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <Label>Access</Label>
      <h1 className="disp mt-3 text-[30px]">Not on the team list</h1>
      <p className="mt-3 text-ink2">{email} isn't invited. Ask Parth to add you.</p>
      <button onClick={onOut} className="mt-8 min-h-11 self-start rounded-full border border-ink2 px-5 py-3 font-semibold">Sign out</button>
    </div>
  );
}
