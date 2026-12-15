import { useState } from "react";
import { sb } from "../lib/supabase";
import { daysToRace } from "../lib/stats";
import { Label, btnPrimary, btnQuiet } from "../components/ui";

export function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [useCode, setUseCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const clean = email.trim().toLowerCase();
  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await sb.auth.signInWithOtp({ email: clean, options: { emailRedirectTo: location.origin + location.pathname } });
    setBusy(false);
    if (error) setErr(/invite|signups|403/i.test(error.message) ? "That email isn't on the team list." : error.message); else setSent(true);
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await sb.auth.verifyOtp({ email: clean, token: code.trim(), type: "email" });
    setBusy(false);
    if (error) setErr("That code didn't work. Check it, or ask for a new one.");
  }
  const inp = "w-full border-0 border-b border-ink bg-transparent px-0 py-3 text-xl outline-none placeholder:text-ink3 focus:border-signal";
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <Label>IRONMAN 70.3 · Calgary · 25 Jul 2027</Label>
      <div className="num -ml-[0.05em] mt-6 text-[160px]">{daysToRace()}</div>
      <h1 className="serif mt-2 text-[44px]">days to go.<br /><span className="text-ink3">Sign in to train.</span></h1>
      {!sent ? (
        <form onSubmit={send} className="mt-10 space-y-6">
          <label className="block"><Label className="mb-1">Team email</Label><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inp} /></label>
          <button disabled={busy} className={`${btnPrimary} w-full`}>{busy ? "Sending…" : "Email me a sign-in link"}</button>
          <p className="text-[11px] uppercase tracking-wider text-ink3">Invite only · no passwords</p>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-10 space-y-6">
          <p className="font-serif text-2xl leading-snug">Sent to {clean}. Open the email on this device and tap the link.</p>
          <p className="text-[15px] text-ink2">Not there after a minute? Check spam. You stay signed in on this device afterwards.</p>
          {!useCode ? <button type="button" onClick={() => setUseCode(true)} className={btnQuiet}>I have a code instead</button> : <>
          <label className="block"><Label className="mb-1">Code</Label><input inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="00000000" className={`${inp} num !text-[64px] tracking-[.12em]`} /></label>
          <button disabled={busy || code.length < 6} className={`${btnPrimary} w-full`}>{busy ? "Checking…" : "Sign in"}</button></>}
          <button type="button" onClick={() => { setSent(false); setCode(""); }} className={btnQuiet}>Use a different email</button>
        </form>
      )}
      {err && <p className="mt-4 border-l-2 border-run pl-3 text-run" role="alert">{err}</p>}
    </div>
  );
}
export function NotInvited({ email, onOut }: { email: string; onOut: () => void }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <Label>Access</Label>
      <h1 className="serif mt-3 text-[56px]">Not on the team list.</h1>
      <p className="mt-3 text-ink2">{email} isn't invited. Ask Parth to add you.</p>
      <button onClick={onOut} className="mt-8 self-start rounded-full border border-ink px-5 py-3 font-medium">Sign out</button>
    </div>
  );
}
