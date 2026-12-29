import { useState } from "react";
import { sb } from "../lib/supabase";
import { btnPrimary, toast } from "./ui";

/** Lets a signed-in member set a password, so the Home Screen app can sign in without an emailed link. */
export function PasswordSetup({ demo, email }: { demo: boolean; email: string }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (demo) { toast("Not in the demo."); return; }
    if (pw.length < 8) { toast("Use at least 8 characters."); return; }
    setBusy(true);
    const { error } = await sb.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { toast("Couldn't save it.", error.message); return; }
    setPw("");
    toast("Password saved.", "Use it to sign in on the Home Screen app.");
  }
  return (
    <form onSubmit={save} className="py-1">
      <p className="text-[15px] text-ink2">The emailed link always opens in Safari, so the Home Screen app can't use it. Set a password once and sign in with it there. Let your iPhone suggest a strong one and save it in Passwords, so it fills in by itself.</p>
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <label className="mt-4 block"><span className="label mb-1 block">New password</span>
        <input type="password" name="new-password" autoComplete="new-password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} className="w-full border-0 border-b border-ink2 bg-transparent px-0 py-3 text-xl outline-none focus:border-ink focus:border-b-2" /></label>
      <button disabled={busy || !pw} className={`${btnPrimary} mt-4`}>{busy ? "Saving…" : "Save password"}</button>
    </form>
  );
}
