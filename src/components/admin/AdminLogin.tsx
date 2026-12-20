"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { site } from "@/config/site";

export default function AdminLogin() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
      if (r.ok) { router.refresh(); return; }
      setErr("That password isn't right. Try again.");
    } catch { setErr("Couldn't sign in. Check your connection and try again."); }
    setBusy(false);
  }
  return (
    <div className="grid min-h-dvh place-items-center px-5 py-24">
      <form onSubmit={submit} className="w-full max-w-sm rounded-[22px] border border-line bg-white/50 p-7 shadow-[0_30px_70px_-40px_rgba(51,34,15,.5)]">
        <p className="label text-brown-soft">{site.name}</p>
        <h1 className="mt-1 font-display text-[32px] leading-tight">Admin <em>sign in</em></h1>
        <label htmlFor="admin-pw" className="label mb-2 mt-6 block">Password</label>
        <input id="admin-pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className="w-full rounded-xl border-[1.5px] border-line bg-white/70 px-4 py-3 text-[16px] outline-none focus:border-brown" />
        {err && <p role="alert" className="mt-2 text-[14px] text-[#b3261e]">{err}</p>}
        <button type="submit" disabled={busy || !pw} className="mt-5 min-h-[48px] w-full rounded-full bg-brown font-semibold text-cream disabled:opacity-60">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
