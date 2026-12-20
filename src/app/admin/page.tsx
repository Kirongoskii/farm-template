import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { site } from "@/config/site";
import { adminLocked, isAdminAuthed } from "@/lib/admin-auth";
import { supabaseEnabled } from "@/lib/orders";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminLogin from "@/components/admin/AdminLogin";

export const metadata: Metadata = {
  title: { absolute: "Orders · " + site.name + " admin" },
  robots: { index: false, follow: false, nocache: true },
};

async function AdminContent() {
  await connection(); // render per request so ADMIN_PASSWORD and the sign-in cookie are checked at runtime
  if (!site.features.adminDashboard) notFound();
  const locked = adminLocked();
  const authed = await isAdminAuthed();
  if (!authed) return <AdminLogin />;
  return <AdminDashboard locked={locked} storage={supabaseEnabled() ? "supabase" : "memory"} />;
}

/** /admin: order dashboard. Open demo mode unless ADMIN_PASSWORD is set in the environment. */
export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <AdminContent />
    </Suspense>
  );
}
