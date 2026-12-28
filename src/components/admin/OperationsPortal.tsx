"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import PhotoStockEntry from "@/components/admin/PhotoStockEntry";
import PortalSections from "@/components/admin/PortalSections";
import VoiceLogBar from "@/components/admin/VoiceLogBar";
import RiderDispatchPanel from "@/components/admin/RiderDispatchPanel";
import StatusPosterStudio from "@/components/admin/StatusPosterStudio";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  PAYMENT_STATUS_LABELS,
  TENANT_ORDER_STATUS_LABELS,
  TENANT_ORDER_STATUSES,
  VERTICAL_COPY,
  formatEatTime,
  formatKes,
  getEatDateString,
  type CatalogItem,
  type DeliveryZone,
  type PaymentEvent,
  type TenantMembership,
  type TenantOrder,
  type TenantOrderItem,
  type TenantOrderStatus,
} from "@/lib/tenant-types";

type TabId = "overview" | "stock" | "inventory" | "zones" | "orders" | "customers" | "poster" | "expenses" | "reports" | "automations";

interface Props {
  userEmail: string;
  userId: string;
  memberships: TenantMembership[];
  initialCatalog: CatalogItem[];
  initialZones: DeliveryZone[];
  initialOrders: TenantOrder[];
  initialPaymentEvents: PaymentEvent[];
}

export default function OperationsPortal({
  userEmail,
  userId,
  memberships,
  initialCatalog,
  initialZones,
  initialOrders,
  initialPaymentEvents,
}: Props) {
  const router = useRouter();
  const [activeTenantId, setActiveTenantId] = useState(memberships[0].tenant.id);
  const [activeTab, setActiveTab] = useState<TabId>("stock");

  const [catalog, setCatalog] = useState<CatalogItem[]>(initialCatalog);
  const [zones, setZones] = useState<DeliveryZone[]>(initialZones);
  const [orders, setOrders] = useState<TenantOrder[]>(initialOrders);
  const [paymentEvents, setPaymentEvents] = useState<PaymentEvent[]>(initialPaymentEvents);

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastUpdatedIso, setLastUpdatedIso] = useState<string>(() => {
    const latest = initialCatalog.reduce<string | null>(
      (acc, item) => (!acc || item.updated_at > acc ? item.updated_at : acc),
      null
    );
    return latest ?? new Date().toISOString();
  });

  // Add Item modal state
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("");
  const [newItemUnit, setNewItemUnit] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemStock, setNewItemStock] = useState("");
  const [newItemNotes, setNewItemNotes] = useState("");

  // Add Zone modal state
  const [showAddZone, setShowAddZone] = useState(false);
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneFee, setNewZoneFee] = useState("150");
  const [newZoneMin, setNewZoneMin] = useState("500");
  const [newZoneEta, setNewZoneEta] = useState("Same-day · 2–4 hrs");

  const activeMembership =
    memberships.find((m) => m.tenant.id === activeTenantId) ?? memberships[0];
  const tenant = activeMembership.tenant;
  const copy = VERTICAL_COPY[tenant.vertical_type];

  function flashSaved(msg: string) {
    setSavedToast(msg);
    setLastUpdatedIso(new Date().toISOString());
    setTimeout(() => {
      setSavedToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }

  async function handleTenantSwitch(nextTenantId: string) {
    setActiveTenantId(nextTenantId);
    setSelectedCategory("All");
    setErrorBanner(null);
    const supabase = createClient();
    const [cRes, zRes, oRes, pRes] = await Promise.all([
      supabase.from("catalog_items").select("*").eq("tenant_id", nextTenantId).order("sort_order").order("name"),
      supabase.from("delivery_zones").select("*").eq("tenant_id", nextTenantId).order("sort_order").order("name"),
      supabase.from("tenant_orders").select("*").eq("tenant_id", nextTenantId).order("created_at", { ascending: false }).limit(60),
      supabase.from("payment_events").select("*").eq("tenant_id", nextTenantId).order("created_at", { ascending: false }).limit(25),
    ]);
    setCatalog((cRes.data as CatalogItem[]) ?? []);
    setZones((zRes.data as DeliveryZone[]) ?? []);
    setOrders((oRes.data as TenantOrder[]) ?? []);
    setPaymentEvents((pRes.data as PaymentEvent[]) ?? []);
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  }

  // --- Daily Stock Board actions ---
  const categories = useMemo(() => {
    const unique = Array.from(new Set(catalog.map((i) => i.category)));
    return ["All", ...unique];
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    if (selectedCategory === "All") return catalog;
    return catalog.filter((i) => i.category === selectedCategory);
  }, [catalog, selectedCategory]);

  const availableCount = catalog.filter((i) => i.is_available).length;
  const soldOutCount = catalog.length - availableCount;

  async function toggleAvailability(item: CatalogItem) {
    const nextAvail = !item.is_available;
    setErrorBanner(null);
    setCatalog((prev) =>
      prev.map((c) => (c.id === item.id ? { ...c, is_available: nextAvail } : c))
    );
    setSavingId(item.id);

    const supabase = createClient();
    const { error } = await supabase
      .from("catalog_items")
      .update({ is_available: nextAvail, updated_by: userId })
      .eq("id", item.id);

    setSavingId(null);
    if (error) {
      setCatalog((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, is_available: item.is_available } : c))
      );
      setErrorBanner("Could not update item status. Please try again.");
      return;
    }
    flashSaved(`${item.name} marked ${nextAvail ? "Available" : "Sold Out"}`);
  }

  async function updateCatalogFields(
    item: CatalogItem,
    patch: { price_kes?: number; stock_qty?: number | null }
  ) {
    setErrorBanner(null);
    setSavingId(item.id);
    const supabase = createClient();
    const { error } = await supabase
      .from("catalog_items")
      .update({ ...patch, updated_by: userId })
      .eq("id", item.id);

    setSavingId(null);
    if (error) {
      setErrorBanner("Could not save changes. Please check your numbers and try again.");
      return;
    }
    setCatalog((prev) =>
      prev.map((c) => (c.id === item.id ? { ...c, ...patch } : c))
    );
    flashSaved(`Updated ${item.name}`);
  }

  async function handleAddItem(e: FormEvent) {
    e.preventDefault();
    setErrorBanner(null);
    const name = newItemName.trim();
    const category = newItemCategory.trim() || (tenant.vertical_type === "farm" ? "Eggs" : "Mains");
    const unit = newItemUnit.trim() || "1 unit";
    const price = Math.max(0, Math.round(Number(newItemPrice || 0)));
    const stock = newItemStock.trim() === "" ? null : Math.max(0, Math.round(Number(newItemStock)));
    const sku =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 32) +
      "-" +
      String(Date.now()).slice(-3);

    const supabase = createClient();
    const { data, error } = await supabase
      .from("catalog_items")
      .insert({
        tenant_id: tenant.id,
        sku,
        name,
        category,
        unit,
        price_kes: price,
        stock_qty: stock,
        is_available: true,
        sort_order: (catalog.length + 1) * 10,
        notes: newItemNotes.trim() || null,
        updated_by: userId,
      })
      .select("*")
      .single();

    if (error || !data) {
      setErrorBanner("Could not add item. Please make sure the name and price are valid.");
      return;
    }

    setCatalog((prev) => [...prev, data as CatalogItem]);
    setNewItemName("");
    setNewItemCategory("");
    setNewItemUnit("");
    setNewItemPrice("");
    setNewItemStock("");
    setNewItemNotes("");
    setShowAddItem(false);
    flashSaved(`Added ${name}`);
  }

  // --- Delivery Zones actions ---
  async function toggleZone(zone: DeliveryZone) {
    const nextActive = !zone.is_active;
    setZones((prev) => prev.map((z) => (z.id === zone.id ? { ...z, is_active: nextActive } : z)));
    const supabase = createClient();
    const { error } = await supabase
      .from("delivery_zones")
      .update({ is_active: nextActive })
      .eq("id", zone.id);
    if (error) {
      setZones((prev) => prev.map((z) => (z.id === zone.id ? { ...z, is_active: zone.is_active } : z)));
      setErrorBanner("Could not update delivery zone.");
      return;
    }
    flashSaved(`${zone.name} ${nextActive ? "activated" : "paused"}`);
  }

  async function updateZoneFields(
    zone: DeliveryZone,
    patch: { delivery_fee_kes?: number; min_order_kes?: number; eta_label?: string }
  ) {
    const supabase = createClient();
    const { error } = await supabase
      .from("delivery_zones")
      .update(patch)
      .eq("id", zone.id);
    if (error) {
      setErrorBanner("Could not save delivery zone changes.");
      return;
    }
    setZones((prev) => prev.map((z) => (z.id === zone.id ? { ...z, ...patch } : z)));
    flashSaved(`Saved ${zone.name}`);
  }

  async function handleAddZone(e: FormEvent) {
    e.preventDefault();
    setErrorBanner(null);
    const name = newZoneName.trim();
    if (!name) return;

    const supabase = createClient();
    const { data, error } = await supabase
      .from("delivery_zones")
      .insert({
        tenant_id: tenant.id,
        name,
        delivery_fee_kes: Math.max(0, Math.round(Number(newZoneFee || 0))),
        min_order_kes: Math.max(0, Math.round(Number(newZoneMin || 0))),
        eta_label: newZoneEta.trim() || "Same-day delivery",
        is_active: true,
        sort_order: (zones.length + 1) * 10,
      })
      .select("*")
      .single();

    if (error || !data) {
      setErrorBanner("Could not add delivery zone. That area name may already exist.");
      return;
    }
    setZones((prev) => [...prev, data as DeliveryZone]);
    setNewZoneName("");
    setShowAddZone(false);
    flashSaved(`Added ${name}`);
  }

  // --- Orders & PayGuard actions ---
  async function updateOrderStatus(order: TenantOrder, nextStatus: TenantOrderStatus) {
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, order_status: nextStatus } : o))
    );
    const supabase = createClient();
    const { error } = await supabase
      .from("tenant_orders")
      .update({ order_status: nextStatus })
      .eq("id", order.id);
    if (error) {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, order_status: order.order_status } : o))
      );
      setErrorBanner("Could not update dispatch status.");
      return;
    }
    flashSaved(`Order ${order.order_code} → ${TENANT_ORDER_STATUS_LABELS[nextStatus]}`);
  }

  // Live 7:00 PM EAT Owner Summary computation
  const dailySummary = useMemo(() => {
    const todayEat = getEatDateString();
    const todayOrders = orders.filter((o) => getEatDateString(new Date(o.created_at)) === todayEat);
    const verified = todayOrders.filter((o) => o.payment_status === "paid_verified");
    const awaiting = todayOrders.filter(
      (o) => (o.payment_status === "unpaid" || o.payment_status === "stk_sent") && o.order_status !== "cancelled"
    );
    const verifiedTotal = verified.reduce((s, o) => s + Number(o.total_kes ?? 0), 0);
    const awaitingTotal = awaiting.reduce((s, o) => s + Number(o.total_kes ?? 0), 0);

    const counts = new Map<string, number>();
    for (const o of todayOrders) {
      if (o.order_status === "cancelled") continue;
      const list = Array.isArray(o.items) ? (o.items as TenantOrderItem[]) : [];
      for (const item of list) {
        const label = item.name || item.sku || "Item";
        counts.set(label, (counts.get(label) ?? 0) + Number(item.qty ?? 1));
      }
    }
    const topItems = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return {
      todayEat,
      orderCount: todayOrders.length,
      verifiedCount: verified.length,
      verifiedTotal,
      awaitingCount: awaiting.length,
      awaitingTotal,
      topItems,
    };
  }, [orders]);

  return (
    <div className="min-h-dvh bg-cream text-brown pt-20 pb-16">
      {/* Top Operations Header */}
      <header className="sticky top-0 z-30 border-b border-brown/12 bg-cream/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-full bg-brown text-accent flex items-center justify-center font-display text-lg shrink-0">
              {tenant.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {memberships.length > 1 ? (
                  <select
                    aria-label="Switch business"
                    value={tenant.id}
                    onChange={(e) => handleTenantSwitch(e.target.value)}
                    className="font-display text-lg sm:text-xl bg-transparent border-b border-brown/25 pr-2 focus:outline-none"
                  >
                    {memberships.map((m) => (
                      <option key={m.tenant.id} value={m.tenant.id}>
                        {m.tenant.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <h1 className="font-display text-lg sm:text-xl font-normal truncate">
                    {tenant.name}
                  </h1>
                )}
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 rounded-full bg-brown/8 text-brown-soft">
                  {copy.badge}
                </span>
              </div>
              <p className="text-xs text-brown-soft truncate">
                Last updated {formatEatTime(lastUpdatedIso)} · {userEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {savedToast && (
              <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-emerald-900 text-cream">
                {savedToast}
              </span>
            )}
            <Link
              href="/"
              className="text-xs font-medium px-3 py-1.5 rounded-full border border-brown/20 hover:bg-brown/5 transition-colors"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-brown text-cream hover:bg-brown/90 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {(
            [
              { id: "overview", label: "Overview" },
              { id: "stock", label: "Daily Stock Board" },
              { id: "inventory", label: "Inventory" },
              { id: "zones", label: "Delivery Zones" },
              { id: "orders", label: "Orders & PayGuard" },
              { id: "customers", label: "Customers" },
              { id: "poster", label: "Status Poster" },
              ...(activeMembership.role === "owner"
                ? [
                    { id: "expenses", label: "Expenses" },
                    { id: "reports", label: "Reports" },
                    { id: "automations", label: "Automations" },
                  ]
                : []),
            ] as { id: TabId; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "border-brown text-brown"
                    : "border-transparent text-brown-soft hover:text-brown"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {errorBanner && (
          <div role="alert" className="mb-5 rounded-xl border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-center justify-between gap-3">
            <span>{errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        <VoiceLogBar
          tenantId={activeTenantId}
          userId={userId}
          isOwner={activeMembership.role === "owner"}
          catalog={catalog}
          zones={zones}
          onCatalogUpdated={(updated) => setCatalog(updated)}
          onOrderCreated={(order) => setOrders((prev) => [order, ...prev])}
          onNotify={(msg) => setSavedToast(msg)}
        />

        {(activeTab === "overview" || activeTab === "inventory" || activeTab === "expenses" || activeTab === "automations" || activeTab === "customers" || activeTab === "reports") && (
          <PortalSections
            section={activeTab}
            tenantId={activeTenantId}
            tenantName={activeMembership.tenant.name}
            zones={zones}
            isOwner={activeMembership.role === "owner"}
            catalog={catalog}
            orders={orders}
            onCatalogChanged={() => {
              const supabase = createClient();
              void supabase
                .from("catalog_items")
                .select("*")
                .eq("tenant_id", activeTenantId)
                .order("sort_order")
                .order("name")
                .then(({ data }) => {
                  if (data) setCatalog(data as CatalogItem[]);
                });
            }}
          />
        )}

        {activeTab === "poster" && (
          <StatusPosterStudio
            tenantName={activeMembership.tenant.name}
            whatsappNumber={activeMembership.tenant.whatsapp_number}
            catalog={catalog}
            zones={zones}
            onNotify={(msg) => setSavedToast(msg)}
          />
        )}

        {/* TAB 1: DAILY STOCK BOARD */}
        {activeTab === "stock" && (
          <section aria-label="Daily Stock Board">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-brown-soft">
                  30-Second Daily Update
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-normal tracking-[-0.015em] mt-1">
                  {copy.stockHeading}
                </h2>
                <p className="text-sm text-brown-soft mt-1 max-w-2xl">{copy.stockSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddItem((v) => !v)}
                className="self-start sm:self-auto rounded-full bg-accent hover:bg-accent-hover text-brown font-medium text-sm px-5 py-2.5 transition-colors cursor-pointer shrink-0"
              >
                + {copy.addItemLabel}
              </button>
            </div>

            <PhotoStockEntry
              tenantId={activeTenantId}
              catalog={catalog}
              onSaved={() => {
                const supabase = createClient();
                void supabase
                  .from("catalog_items")
                  .select("*")
                  .eq("tenant_id", activeTenantId)
                  .order("sort_order")
                  .order("name")
                  .then(({ data }) => {
                    if (data) setCatalog(data as CatalogItem[]);
                  });
              }}
            />

            {/* Quick Summary Strip */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="rounded-xl border border-brown/12 bg-[#FFFBF3] p-3.5 sm:p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft">Available Now</p>
                <p className="font-display text-2xl sm:text-3xl mt-1 text-emerald-900">{availableCount}</p>
              </div>
              <div className="rounded-xl border border-brown/12 bg-[#FFFBF3] p-3.5 sm:p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft">Sold Out</p>
                <p className="font-display text-2xl sm:text-3xl mt-1 text-brown-soft">{soldOutCount}</p>
              </div>
              <div className="rounded-xl border border-brown/12 bg-[#FFFBF3] p-3.5 sm:p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft">Live Channels</p>
                <p className="font-display text-lg sm:text-2xl mt-1.5">Web &amp; WhatsApp</p>
              </div>
            </div>

            {/* Add Item Drawer */}
            {showAddItem && (
              <form
                onSubmit={handleAddItem}
                className="mb-6 rounded-2xl border border-brown/18 bg-[#FFFBF3] p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl">{copy.addItemLabel}</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddItem(false)}
                    className="text-xs text-brown-soft hover:text-brown underline"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Item Name *
                    </label>
                    <input
                      required
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      placeholder="e.g. Kienyeji Full Tray"
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Category *
                    </label>
                    <input
                      required
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      placeholder={copy.categoryPlaceholder}
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Unit *
                    </label>
                    <input
                      required
                      value={newItemUnit}
                      onChange={(e) => setNewItemUnit(e.target.value)}
                      placeholder="e.g. 30 eggs, 5 litres, plate"
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Price (KSh) *
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(e.target.value)}
                      placeholder="550"
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Stock Count (Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newItemStock}
                      onChange={(e) => setNewItemStock(e.target.value)}
                      placeholder="50"
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Short Note (Optional)
                    </label>
                    <input
                      value={newItemNotes}
                      onChange={(e) => setNewItemNotes(e.target.value)}
                      placeholder="Packed on delivery morning"
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-full bg-brown text-cream text-sm font-medium px-6 py-2.5 hover:bg-brown/90 cursor-pointer"
                  >
                    Save Item
                  </button>
                </div>
              </form>
            )}

            {/* Category Filters */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-brown text-cream"
                      : "border border-brown/18 bg-[#FFFBF3] text-brown-soft hover:text-brown"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Catalog Items List */}
            <div className="space-y-3">
              {filteredCatalog.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 sm:p-5 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    item.is_available
                      ? "border-brown/14 bg-[#FFFBF3]"
                      : "border-brown/10 bg-cream/60 opacity-80"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft">
                        {item.category} · {item.unit}
                      </span>
                      {savingId === item.id && (
                        <span className="font-mono text-[10px] text-brown-soft">Saving…</span>
                      )}
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-normal mt-0.5">
                      {item.name}
                    </h3>
                    {item.notes && (
                      <p className="text-xs text-brown-soft mt-0.5">{item.notes}</p>
                    )}
                  </div>

                  {/* Quick Inline Price, Stock & One-Tap Toggle */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <label className="flex flex-col">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-brown-soft mb-1">
                        Price (KSh)
                      </span>
                      <input
                        type="number"
                        min={0}
                        defaultValue={item.price_kes}
                        onBlur={(e) => {
                          const val = Math.max(0, Math.round(Number(e.target.value || 0)));
                          if (val !== item.price_kes) {
                            void updateCatalogFields(item, { price_kes: val });
                          }
                        }}
                        className="w-24 rounded-lg border border-brown/20 bg-white px-2.5 py-1.5 text-sm font-mono"
                      />
                    </label>

                    <label className="flex flex-col">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-brown-soft mb-1">
                        Stock Qty
                      </span>
                      <input
                        type="number"
                        min={0}
                        defaultValue={item.stock_qty ?? ""}
                        placeholder="—"
                        onBlur={(e) => {
                          const raw = e.target.value.trim();
                          const val = raw === "" ? null : Math.max(0, Math.round(Number(raw)));
                          if (val !== item.stock_qty) {
                            void updateCatalogFields(item, { stock_qty: val });
                          }
                        }}
                        className="w-20 rounded-lg border border-brown/20 bg-white px-2.5 py-1.5 text-sm font-mono"
                      />
                    </label>

                    <div className="flex flex-col">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-brown-soft mb-1">
                        Status
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleAvailability(item)}
                        className={`min-w-[116px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          item.is_available
                            ? "bg-emerald-900 text-cream hover:bg-emerald-800"
                            : "bg-brown/12 text-brown-soft hover:bg-brown/20"
                        }`}
                      >
                        {item.is_available ? "Available" : "Sold Out"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 2: DELIVERY ZONES */}
        {activeTab === "zones" && (
          <section aria-label="Delivery Zones">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-brown-soft">
                  Coverage &amp; Dispatch Windows
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-normal tracking-[-0.015em] mt-1">
                  Delivery Zones
                </h2>
                <p className="text-sm text-brown-soft mt-1">
                  Pause an area when a route is full, or adjust delivery fees and estimated arrival windows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddZone((v) => !v)}
                className="self-start sm:self-auto rounded-full bg-accent hover:bg-accent-hover text-brown font-medium text-sm px-5 py-2.5 transition-colors cursor-pointer"
              >
                + Add Delivery Zone
              </button>
            </div>

            {showAddZone && (
              <form
                onSubmit={handleAddZone}
                className="mb-6 rounded-2xl border border-brown/18 bg-[#FFFBF3] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl">New Delivery Zone</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddZone(false)}
                    className="text-xs text-brown-soft underline"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Area Name *
                    </label>
                    <input
                      required
                      value={newZoneName}
                      onChange={(e) => setNewZoneName(e.target.value)}
                      placeholder="e.g. South B & South C"
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Delivery Fee (KSh)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newZoneFee}
                      onChange={(e) => setNewZoneFee(e.target.value)}
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Minimum Order (KSh)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newZoneMin}
                      onChange={(e) => setNewZoneMin(e.target.value)}
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft mb-1">
                      Delivery Window
                    </label>
                    <input
                      value={newZoneEta}
                      onChange={(e) => setNewZoneEta(e.target.value)}
                      placeholder="Wed & Sat · 10am–2pm"
                      className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-full bg-brown text-cream text-sm font-medium px-6 py-2.5 cursor-pointer"
                  >
                    Save Zone
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {zones.map((zone) => (
                <div
                  key={zone.id}
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    zone.is_active ? "border-brown/14 bg-[#FFFBF3]" : "border-brown/10 bg-cream/60 opacity-75"
                  }`}
                >
                  <div>
                    <h3 className="font-display text-lg sm:text-xl">{zone.name}</h3>
                    <p className="text-xs text-brown-soft mt-0.5">
                      Min order {formatKes(zone.min_order_kes)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex flex-col">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-brown-soft mb-1">
                        Fee (KSh)
                      </span>
                      <input
                        type="number"
                        min={0}
                        defaultValue={zone.delivery_fee_kes}
                        onBlur={(e) => {
                          const fee = Math.max(0, Math.round(Number(e.target.value || 0)));
                          if (fee !== zone.delivery_fee_kes) {
                            void updateZoneFields(zone, { delivery_fee_kes: fee });
                          }
                        }}
                        className="w-24 rounded-lg border border-brown/20 bg-white px-2.5 py-1.5 text-sm font-mono"
                      />
                    </label>

                    <label className="flex flex-col">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-brown-soft mb-1">
                        Delivery Window
                      </span>
                      <input
                        defaultValue={zone.eta_label}
                        onBlur={(e) => {
                          const eta = e.target.value.trim();
                          if (eta && eta !== zone.eta_label) {
                            void updateZoneFields(zone, { eta_label: eta });
                          }
                        }}
                        className="w-48 rounded-lg border border-brown/20 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </label>

                    <div className="flex flex-col">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-brown-soft mb-1">
                        Route
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleZone(zone)}
                        className={`min-w-[96px] rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer ${
                          zone.is_active
                            ? "bg-emerald-900 text-cream"
                            : "bg-brown/12 text-brown-soft"
                        }`}
                      >
                        {zone.is_active ? "Active" : "Paused"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: ORDERS & PAYGUARD */}
        {activeTab === "orders" && (
          <section aria-label="Orders and PayGuard" className="space-y-6">
            <RiderDispatchPanel
              tenantId={activeTenantId}
              tenantName={activeMembership.tenant.name}
              orders={orders}
              onOrdersMarkedDispatched={(ids) =>
                setOrders((prev) =>
                  prev.map((o) =>
                    ids.includes(o.id) && ["new", "confirmed", "packing"].includes(o.order_status)
                      ? { ...o, order_status: "dispatched" }
                      : o
                  )
                )
              }
              onNotify={(msg) => setSavedToast(msg)}
            />
            {/* 7:00 PM Owner Summary Preview Panel */}
            <div className="rounded-2xl bg-brown text-cream p-5 sm:p-7 grid md:grid-cols-[1.2fr_1fr] gap-6 items-center">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
                  7:00 PM EAT Owner Summary · Live Preview
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-normal mt-1">
                  Today’s Verified Takings ({dailySummary.todayEat})
                </h2>
                <p className="text-sm text-cream/75 mt-2">
                  Orders are marked Verified M-Pesa only when Safaricom confirms the payment directly to your business Till or Paybill — never from a forwarded screenshot.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-cream/8 border border-cream/12 p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-cream/60">Verified M-Pesa</p>
                  <p className="font-display text-xl sm:text-2xl text-accent mt-1">
                    {formatKes(dailySummary.verifiedTotal)}
                  </p>
                  <p className="text-xs text-cream/70 mt-0.5">{dailySummary.verifiedCount} paid orders</p>
                </div>
                <div className="rounded-xl bg-cream/8 border border-cream/12 p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-cream/60">Awaiting Payment</p>
                  <p className="font-display text-xl sm:text-2xl mt-1">
                    {formatKes(dailySummary.awaitingTotal)}
                  </p>
                  <p className="text-xs text-cream/70 mt-0.5">{dailySummary.awaitingCount} unpaid orders</p>
                </div>
              </div>
            </div>

            {/* Orders List */}
            <div>
              <h3 className="font-display text-2xl mb-3">Orders &amp; Dispatch Queue</h3>
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-brown/14 bg-[#FFFBF3] p-8 text-center">
                  <p className="font-display text-xl">No orders recorded yet</p>
                  <p className="text-sm text-brown-soft mt-1.5 max-w-md mx-auto">
                    New WhatsApp, storefront, and phone orders for {tenant.name} will appear here automatically with live M-Pesa verification status.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => {
                    const isVerified = order.payment_status === "paid_verified";
                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl border border-brown/14 bg-[#FFFBF3] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-medium">{order.order_code}</span>
                            <span
                              className={`font-mono text-[10px] uppercase tracking-[0.08em] px-2.5 py-0.5 rounded-full ${
                                isVerified
                                  ? "bg-emerald-900 text-cream"
                                  : "bg-amber-200/80 text-brown"
                              }`}
                            >
                              {order.payment_status === "paid_verified" && order.payment_environment === "sandbox"
                                ? "Sandbox test payment"
                                : PAYMENT_STATUS_LABELS[order.payment_status]}
                            </span>
                            {order.mpesa_receipt_number && (
                              <span className="font-mono text-[11px] text-emerald-900">
                                Receipt: {order.mpesa_receipt_number}
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-sm">
                            {order.customer_name} · {order.customer_phone}
                          </p>
                          <p className="text-xs text-brown-soft">
                            {Array.isArray(order.items) && order.items.length > 0
                            ? order.items.map((item) => (item.qty ?? 1) + " × " + (item.name || item.sku || "Item")).join(", ")
                            : "Order"}
                            <br />
                            {order.delivery_address || "Pickup / Area confirmed on WhatsApp"} · {formatEatTime(order.created_at)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-right mr-2">
                            <p className="font-display text-lg">{formatKes(order.total_kes)}</p>
                            <p className="font-mono text-[10px] uppercase text-brown-soft">
                              {order.channel}
                            </p>
                          </div>
                          <select
                            aria-label={`Dispatch status for ${order.order_code}`}
                            value={order.order_status}
                            onChange={(e) =>
                              void updateOrderStatus(order, e.target.value as TenantOrderStatus)
                            }
                            className="rounded-full border border-brown/25 bg-white px-3.5 py-1.5 text-xs font-medium"
                          >
                            {TENANT_ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {TENANT_ORDER_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Immutable Payment Audit Log */}
            <div>
              <h3 className="font-display text-xl mb-2">Direct M-Pesa Confirmation Log</h3>
              <p className="text-xs text-brown-soft mb-3">
                Read-only record of every Safaricom payment confirmation received for your business Till or Paybill.
              </p>
              {paymentEvents.length === 0 ? (
                <div className="rounded-xl border border-brown/12 bg-[#FFFBF3] p-5 text-xs text-brown-soft">
                  No M-Pesa confirmations logged yet. Once Direct M-Pesa Confirmation is active, every payment confirmation will appear here automatically.
                </div>
              ) : (
                <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] divide-y divide-brown/10 overflow-hidden">
                  {paymentEvents.map((ev) => (
                    <div key={ev.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono font-medium">
                          {ev.mpesa_receipt_number || ev.event_type}
                        </span>
                        {ev.payer_phone && <span className="text-brown-soft ml-2">{ev.payer_phone}</span>}
                      </div>
                      <div className="flex items-center gap-3">
                        {ev.amount_kes != null && (
                          <span className="font-mono font-medium">{formatKes(ev.amount_kes)}</span>
                        )}
                        <span className="text-brown-soft">{formatEatTime(ev.created_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
