"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { site } from "@/config/site";

type Mode = "password" | "link" | "reset";

export default function OwnerSignIn({
  configMissing = false,
  linkError = false,
}: {
  configMissing?: boolean;
  linkError?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    linkError ? "That sign-in link has expired or was already used. Request a new one below." : null
  );
  const [notice, setNotice] = useState<string | null>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  async function handlePassword(e: FormEvent) {
    e.preventDefault();
    if (configMissing) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError("Incorrect email or password. You can also use “Email me a sign-in link” instead.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the sign-in service. Please try again in a moment.");
      setLoading(false);
    }
  }

  async function handleEmailLink(e: FormEvent) {
    e.preventDefault();
    if (configMissing) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    const redirectTo =
      mode === "reset"
        ? `${window.location.origin}/admin?setup=password`
        : `${window.location.origin}/admin`;
    try {
      const supabase = createClient();
      const result =
        mode === "reset"
          ? await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo })
          : await supabase.auth.signInWithOtp({
              email: email.trim(),
              options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
            });
      setLoading(false);
      if (result.error) {
        setError(
          mode === "reset"
            ? "We could not send the password email. Check the address and try again in a minute."
            : "We could not send a sign-in link to that email. Use the owner email for this business, then try again in a minute."
        );
        return;
      }
      setNotice(
        mode === "reset"
          ? "Check your inbox. Open the email and follow the link to choose your password."
          : "Check your inbox. Open the sign-in link on this device to enter the Owner Portal."
      );
    } catch {
      setLoading(false);
      setError("Could not reach the sign-in service. Please try again in a moment.");
    }
  }

  const tabClass = (active: boolean) =>
    "flex-1 rounded-full px-2.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer " +
    (active ? "bg-brown text-cream" : "text-brown-soft hover:text-brown");

  return (
    <main className="min-h-dvh bg-cream text-brown flex items-center justify-center px-4 sm:px-5 pt-20 sm:pt-28 pb-14">
      <div className="w-full max-w-[920px] grid md:grid-cols-[1.05fr_1fr] border border-brown/15 bg-[#FFFBF3] shadow-[0_24px_70px_-36px_rgba(51,34,15,0.28)] rounded-2xl overflow-hidden">
        <div className="order-2 md:order-1 bg-brown text-cream p-6 sm:p-10 flex flex-col justify-between gap-6 sm:gap-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
              {site.name} · Operations Portal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-[-0.02em] leading-[1.08] mt-3">
              Daily stock &amp; verified <em className="text-accent">M-Pesa</em> dispatch.
            </h1>
            <p className="text-cream/80 text-sm sm:text-[15px] leading-relaxed mt-4">
              Update today’s harvest availability in 30 seconds, manage Nairobi delivery zones, and review every confirmed M-Pesa order before dispatch.
            </p>
          </div>

          <div className="border-t border-cream/15 pt-5 space-y-2.5 text-xs text-cream/75">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono uppercase tracking-[0.08em] text-cream/55">Daily Stock</span>
              <span>One-tap Available / Sold Out</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono uppercase tracking-[0.08em] text-cream/55">PayGuard</span>
              <span>Direct M-Pesa Confirmation</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono uppercase tracking-[0.08em] text-cream/55">Daily Digest</span>
              <span>7:00 PM EAT Owner Summary</span>
            </div>
          </div>
        </div>

        <div className="order-1 md:order-2 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-brown-soft">
              Private Staff Access
            </p>
            <h2 className="font-display text-2xl sm:text-[28px] font-normal tracking-[-0.015em] mt-1">
              Owner &amp; Staff Sign-In
            </h2>
          </div>

          {configMissing ? (
            <div className="rounded-xl border border-amber-700/25 bg-amber-100/60 p-4 text-sm text-brown">
              Operations sign-in is not connected yet. Add the storefront database keys in your hosting settings to enable staff access.
            </div>
          ) : (
            <>
              <div className="mb-5 flex flex-row gap-1 rounded-full border border-brown/15 bg-cream p-1" role="tablist" aria-label="Sign-in method">
                <button type="button" role="tab" aria-selected={mode === "password"} className={tabClass(mode === "password")} onClick={() => switchMode("password")}>
                  Email &amp; Password
                </button>
                <button type="button" role="tab" aria-selected={mode === "link"} className={tabClass(mode === "link")} onClick={() => switchMode("link")}>
                  Email sign-in link
                </button>
              </div>

              {mode === "password" ? (
                <form onSubmit={handlePassword} className="space-y-4">
                  <div>
                    <label htmlFor="admin-email" className="block font-mono text-[11px] uppercase tracking-[0.1em] text-brown-soft mb-1.5">
                      Business Email
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@example.com"
                      className="w-full rounded-xl border border-brown/20 bg-white px-3.5 py-2.5 text-sm text-brown placeholder:text-brown/40 focus:border-brown focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="admin-password" className="block font-mono text-[11px] uppercase tracking-[0.1em] text-brown-soft">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="font-mono text-[11px] text-brown-soft hover:text-brown underline underline-offset-2"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-brown/20 bg-white px-3.5 py-2.5 text-sm text-brown placeholder:text-brown/40 focus:border-brown focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div role="alert" className="rounded-xl border border-red-800/20 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-full bg-accent hover:bg-accent-hover text-brown font-medium text-sm py-3 px-5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {loading ? "Signing in…" : "Sign In to Operations"}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode("reset")}
                    className="text-xs text-brown-soft hover:text-brown underline underline-offset-2 cursor-pointer"
                  >
                    Set / Reset Password
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailLink} className="space-y-4">
                  <p className="text-sm text-brown-soft leading-relaxed">
                    {mode === "reset"
                      ? "Enter your business email and we’ll send a link so you can choose your own password."
                      : "Enter your business email and we’ll send a one-click sign-in link. No password needed."}
                  </p>
                  <div>
                    <label htmlFor="admin-link-email" className="block font-mono text-[11px] uppercase tracking-[0.1em] text-brown-soft mb-1.5">
                      Business Email
                    </label>
                    <input
                      id="admin-link-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@example.com"
                      className="w-full rounded-xl border border-brown/20 bg-white px-3.5 py-2.5 text-sm text-brown placeholder:text-brown/40 focus:border-brown focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div role="alert" className="rounded-xl border border-red-800/20 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                      {error}
                    </div>
                  )}
                  {notice && (
                    <div role="status" className="rounded-xl border border-emerald-900/20 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950">
                      {notice}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-full bg-accent hover:bg-accent-hover text-brown font-medium text-sm py-3 px-5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {loading ? "Sending…" : mode === "reset" ? "Email me a password link" : "Email me a sign-in link"}
                  </button>

                  {mode === "reset" && (
                    <button
                      type="button"
                      onClick={() => switchMode("password")}
                      className="text-xs text-brown-soft hover:text-brown underline underline-offset-2 cursor-pointer"
                    >
                      Back to email &amp; password
                    </button>
                  )}
                </form>
              )}
            </>
          )}

          <div className="mt-6 pt-5 border-t border-brown/10 flex items-center justify-between text-xs text-brown-soft">
            <Link href="/" className="hover:text-brown underline underline-offset-2">
              ← Back to storefront
            </Link>
            <span>Origin Technologies</span>
          </div>
        </div>
      </div>
    </main>
  );
}
