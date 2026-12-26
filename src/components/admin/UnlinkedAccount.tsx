"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function UnlinkedAccount({ email }: { email: string }) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  }

  return (
    <main className="min-h-dvh bg-cream text-brown flex items-center justify-center px-5 pt-24 sm:pt-28 pb-14">
      <div className="w-full max-w-md rounded-2xl border border-brown/15 bg-[#FFFBF3] p-8 space-y-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-brown-soft">
            Access Pending
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-normal mt-1">
            Account not linked to a business yet
          </h1>
          <p className="text-sm text-brown-soft mt-3 leading-relaxed">
            You are signed in as <strong className="text-brown">{email}</strong>, but this login has not been assigned to a business workspace yet. Ask your administrator to link your account, then refresh this page.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-full bg-brown text-cream text-sm font-medium px-5 py-2.5 cursor-pointer"
          >
            Sign Out
          </button>
          <Link href="/" className="text-sm text-brown-soft hover:text-brown underline underline-offset-2">
            Back to storefront
          </Link>
        </div>
      </div>
    </main>
  );
}
