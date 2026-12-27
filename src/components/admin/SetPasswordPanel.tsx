"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SetPasswordPanel({ forceOpen = false }: { forceOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(() => {
    if (forceOpen) return true;
    if (typeof window === "undefined") return false;
    const hash = window.location.hash;
    const params = new URLSearchParams(window.location.search);
    return hash.includes("type=recovery") || params.get("type") === "recovery" || params.get("setup") === "password";
  });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setOpen(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      setError("Could not save the password. Request a new password link and try again.");
      return;
    }
    setDone(true);
    router.replace("/admin");
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-brown/45 px-5">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl border border-brown/15 bg-[#FFFBF3] p-6 sm:p-7 text-brown shadow-[0_24px_70px_-36px_rgba(51,34,15,0.4)]">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-brown-soft">Owner Portal</p>
        <h2 className="font-display text-2xl font-normal mt-1">Choose your password</h2>
        <p className="text-sm text-brown-soft mt-2">Set a password you can use next time, or skip and keep signing in with an emailed link.</p>
        {done ? (
          <p role="status" className="mt-4 text-sm text-emerald-900">Password saved. You can use it the next time you sign in.</p>
        ) : (
          <div className="mt-4 space-y-3">
            <label className="block">
              <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-brown-soft mb-1.5">New password</span>
              <input type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-brown/20 bg-white px-3.5 py-2.5 text-sm" />
            </label>
            <label className="block">
              <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-brown-soft mb-1.5">Confirm password</span>
              <input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full rounded-xl border border-brown/20 bg-white px-3.5 py-2.5 text-sm" />
            </label>
            {error && <p role="alert" className="text-xs text-red-900">{error}</p>}
            <div className="flex items-center gap-3 pt-1">
              <button type="submit" disabled={saving} className="rounded-full bg-accent hover:bg-accent-hover px-5 py-2.5 text-sm font-medium cursor-pointer disabled:opacity-60">
                {saving ? "Saving…" : "Save password"}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="text-sm text-brown-soft underline underline-offset-2 cursor-pointer">
                Skip for now
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
