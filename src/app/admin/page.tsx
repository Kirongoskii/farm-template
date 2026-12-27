import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { site } from "@/config/site";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import OwnerSignIn from "@/components/admin/OwnerSignIn";
import OperationsPortal from "@/components/admin/OperationsPortal";
import UnlinkedAccount from "@/components/admin/UnlinkedAccount";
import SetPasswordPanel from "@/components/admin/SetPasswordPanel";
import type {
  CatalogItem,
  DeliveryZone,
  PaymentEvent,
  Tenant,
  TenantMembership,
  TenantOrder,
} from "@/lib/tenant-types";

export const metadata: Metadata = {
  title: { absolute: "Operations · " + site.name },
  robots: { index: false, follow: false, nocache: true },
};

type AdminSearch = { code?: string; type?: string; error?: string; error_description?: string };

async function AdminContent({ searchParams }: { searchParams: Promise<AdminSearch> }) {
  await connection();
  if (!site.features.adminDashboard) notFound();

  const params = await searchParams;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <OwnerSignIn configMissing />;
  }

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) redirect("/admin?link=expired");
    redirect(params.type === "recovery" ? "/admin?setup=password" : "/admin");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <OwnerSignIn linkError={Boolean(params.error) || (params as AdminSearch & { link?: string }).link === "expired"} />;
  }

  const { data: rawMemberships } = await supabase
    .from("tenant_members")
    .select("id, tenant_id, user_id, role, display_name, tenants(*)")
    .eq("user_id", user.id);

  const memberships: TenantMembership[] = (rawMemberships ?? [])
    .map((row) => {
      const tenantObj = Array.isArray(row.tenants) ? row.tenants[0] : row.tenants;
      if (!tenantObj) return null;
      return {
        id: row.id as string,
        tenant_id: row.tenant_id as string,
        user_id: row.user_id as string,
        role: row.role as TenantMembership["role"],
        display_name: (row.display_name as string | null) ?? null,
        tenant: tenantObj as Tenant,
      };
    })
    .filter((m): m is TenantMembership => m !== null);

  if (memberships.length === 0) {
    return <UnlinkedAccount email={user.email ?? "your account"} />;
  }

  const primaryTenantId = memberships[0].tenant.id;
  const [catalogRes, zonesRes, ordersRes, eventsRes] = await Promise.all([
    supabase
      .from("catalog_items")
      .select("*")
      .eq("tenant_id", primaryTenantId)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("delivery_zones")
      .select("*")
      .eq("tenant_id", primaryTenantId)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("tenant_orders")
      .select("*")
      .eq("tenant_id", primaryTenantId)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("payment_events")
      .select("*")
      .eq("tenant_id", primaryTenantId)
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  const setupPassword = (params as AdminSearch & { setup?: string }).setup === "password" || params.type === "recovery";

  return (
    <>
      <SetPasswordPanel forceOpen={setupPassword} />
      <OperationsPortal
        userEmail={user.email ?? ""}
        userId={user.id}
        memberships={memberships}
        initialCatalog={(catalogRes.data as CatalogItem[]) ?? []}
        initialZones={(zonesRes.data as DeliveryZone[]) ?? []}
        initialOrders={(ordersRes.data as TenantOrder[]) ?? []}
        initialPaymentEvents={(eventsRes.data as PaymentEvent[]) ?? []}
      />
    </>
  );
}

export default function AdminPage({ searchParams }: { searchParams: Promise<AdminSearch> }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-cream text-brown flex items-center justify-center text-sm">
          Loading operations portal…
        </div>
      }
    >
      <AdminContent searchParams={searchParams} />
    </Suspense>
  );
}
