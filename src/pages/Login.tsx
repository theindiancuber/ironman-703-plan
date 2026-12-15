import { useState } from "react";
import { Mail } from "lucide-react";
import { sb } from "../lib/supabase";
import { daysToRace } from "../lib/stats";

export function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await sb.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { emailRedirectTo: location.origin + location.pathname } });
    setBusy(false);
    if (error) setErr(/invite|signups|403/i.test(error.message) ? "This email isn't on the team list." : error.message); else setSent(true);
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) setErr("That code didn't work. Check it, or request a new one.");
  }
  const inp = "w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-4 text-lg text-white placeholder-white/50 outline-none backdrop-blur focus:border-sun2";
  return (
    <div className="hero-bg flex min-h-dvh items-center justify-center p-5 text-white">
      <div className="w-full max-w-sm">
        <img src="icon.svg" alt="" className="pop mx-auto size-20 rounded-3xl shadow-2xl" />
        <h1 className="mt-6 text-center font-display text-5xl font-extrabold uppercase leading-none">70.3 Calgary</h1>
        <p className="mt-2 text-center opacity-80">Training for two · <b>{daysToRace()}</b> days to go</p>
        {!sent ? (
          <form onSubmit={send} className="mt-8 space-y-3">
            <label className="block text-sm font-semibold opacity-85" htmlFor="em">Team email</label>
            <input id="em" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inp} />
            <button disabled={busy} className="sun-grad flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-display text-xl font-bold uppercase tracking-wide disabled:opacity-60"><Mail size={20} />{busy ? "Sending…" : "Email me a sign-in link"}</button>
            <p className="text-center text-sm opacity-70">Invite-only. No passwords.</p>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-8 space-y-3">
            <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur">📬 Sent to <b>{email}</b>.<br />Tap the link in the email, <b>or</b> type the 6-digit code here.</div>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" className={`${inp} text-center font-display text-3xl tracking-[.4em]`} aria-label="Code from the email" />
            <button disabled={busy || code.length < 6} className="sun-grad min-h-14 w-full rounded-2xl font-display text-xl font-bold uppercase tracking-wide disabled:opacity-60">{busy ? "Checking…" : "Sign in"}</button>
            <button type="button" onClick={() => { setSent(false); setCode(""); }} className="block min-h-11 w-full text-sm font-semibold opacity-80">Use a different email</button>
          </form>
        )}
        {err && <p className="mt-3 rounded-xl bg-black/30 p-3 text-center text-sm" role="alert">{err}</p>}
      </div>
    </div>
  );
}
export function NotInvited({ email, onOut }: { email: string; onOut: () => void }) {
  return (
    <div className="hero-bg flex min-h-dvh items-center justify-center p-6 text-center text-white">
      <div className="max-w-sm"><div className="text-6xl">🔒</div><h1 className="mt-4 font-display text-4xl font-extrabold uppercase">Not on the team list</h1><p className="mt-2 opacity-80"><b>{email}</b> isn't invited. Ask Parth to add you.</p><button onClick={onOut} className="mt-6 min-h-12 rounded-2xl bg-white/15 px-6 font-semibold">Sign out</button></div>
    </div>
  );
}
