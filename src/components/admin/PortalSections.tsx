"use client";
import RefillRadarPanel from "@/components/admin/RefillRadarPanel";
import type { DeliveryZone } from "@/lib/tenant-types";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatKes, type CatalogItem, type TenantOrder } from "@/lib/tenant-types";

type Section = "overview" | "inventory" | "expenses" | "automations" | "customers" | "reports";

type Supply = {
  id: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  low_stock_level: number | null;
};

type StockLog = {
  id: string;
  item_kind: string;
  item_name: string;
  before_qty: number | null;
  after_qty: number | null;
  reason: string;
  created_at: string;
};

type Expense = {
  id: string;
  spent_on: string;
  category: string;
  description: string | null;
  amount_kes: number;
};

type Automation = {
  automation_key: string;
  enabled: boolean;
  run_hour: number;
  weekdays: number[];
  recipient_email: string | null;
};

type Run = {
  id: string;
  automation_key: string;
  trigger_kind: string;
  status: string;
  detail: string | null;
  created_at: string;
};

type Consent = { phone: string; customer_name: string | null; consented: boolean };

const LABELS: Record<string, string> = {
  new_order_email: "New order email alert",
  daily_summary: "Daily sales summary",
  delivery_list: "Delivery list",
  low_stock: "Low-stock alert",
  reorder_reminder: "Reorder reminders",
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EXPENSE_CATEGORIES = ["Feed", "Packaging", "Transport", "Wages", "Utilities", "Other"];

function when(iso: string) {
  return new Date(iso).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function phoneKey(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "254" + digits.slice(1);
  if (digits.length === 9) digits = "254" + digits;
  return digits;
}

export default function PortalSections({
  section,
  tenantId,
  tenantName = "Meadowlay Farm",
  zones = [],
  isOwner,
  catalog,
  orders,
  onCatalogChanged,
}: {
  section: Section;
  tenantId: string;
  tenantName?: string;
  zones?: DeliveryZone[];
  isOwner: boolean;
  catalog: CatalogItem[];
  orders: TenantOrder[];
  onCatalogChanged: () => void;
}) {
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [history, setHistory] = useState<StockLog[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [consents, setConsents] = useState<Consent[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const supabase = createClient();
    const [supplyRes, historyRes] = await Promise.all([
      supabase.from("farm_supplies").select("id, name, category, unit, quantity, low_stock_level").eq("tenant_id", tenantId).order("name"),
      supabase.from("stock_change_log").select("id, item_kind, item_name, before_qty, after_qty, reason, created_at").eq("tenant_id", tenantId).order("created_at", { ascending: false }).limit(40),
    ]);
    setSupplies((supplyRes.data as Supply[]) ?? []);
    setHistory((historyRes.data as StockLog[]) ?? []);
    if (!isOwner) return;
    const [expenseRes, consentRes] = await Promise.all([
      supabase.from("farm_expenses").select("id, spent_on, category, description, amount_kes").eq("tenant_id", tenantId).order("spent_on", { ascending: false }).limit(200),
      supabase.from("customer_reminder_consent").select("phone, customer_name, consented").eq("tenant_id", tenantId),
    ]);
    setExpenses((expenseRes.data as Expense[]) ?? []);
    setConsents((consentRes.data as Consent[]) ?? []);
    const auto = await fetch("/api/admin/automations?tenant_id=" + encodeURIComponent(tenantId));
    if (auto.ok) {
      const body = (await auto.json()) as { settings?: Automation[]; runs?: Run[] };
      setAutomations(body.settings ?? []);
      setRuns(body.runs ?? []);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void reload(); }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId, section, isOwner]);

  const sales = useMemo(() => orders.filter((o) => o.order_status !== "cancelled").reduce((sum, o) => sum + Number(o.total_kes || 0), 0), [orders]);
  const paidSales = useMemo(() => orders.filter((o) => o.payment_status === "paid_verified" && o.order_status !== "cancelled").reduce((sum, o) => sum + Number(o.total_kes || 0), 0), [orders]);
  const expenseTotal = useMemo(() => expenses.reduce((sum, e) => sum + Number(e.amount_kes || 0), 0), [expenses]);

  const customers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; orders: TenantOrder[]; total: number }>();
    for (const order of orders) {
      const key = phoneKey(order.customer_phone || order.order_code);
      const current = map.get(key) ?? { name: order.customer_name, phone: order.customer_phone, orders: [], total: 0 };
      current.orders.push(order);
      if (order.order_status !== "cancelled") current.total += Number(order.total_kes || 0);
      map.set(key, current);
    }
    return [...map.values()].sort((a, b) => b.orders.length - a.orders.length);
  }, [orders]);

  if ((section === "expenses" || section === "automations" || section === "reports") && !isOwner) {
    return <p className="rounded-2xl border border-brown/15 bg-[#FFFBF3] p-5 text-sm">Only the owner can open this section.</p>;
  }

  return (
    <section className="portal-section space-y-5" aria-label={section}>
      {notice && <p className="rounded-xl border border-emerald-800/15 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}

      {section === "overview" && (
        <div className="space-y-5">
          <Header kicker="Today at the farm" title="Overview" text="A quick view of orders, stock, and money from the records already saved." />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label="Orders" value={String(orders.length)} />
            <Stat label="Order value" value={formatKes(sales)} />
            <Stat label="Confirmed payments" value={formatKes(paidSales)} />
            {isOwner ? <Stat label="Expenses recorded" value={formatKes(expenseTotal)} /> : <Stat label="Products" value={String(catalog.length)} />}
          </div>
          <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-5">
            <h3 className="font-display text-xl">Stock to watch</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {catalog.filter((item) => item.stock_qty != null && item.low_stock_level != null && item.stock_qty <= item.low_stock_level).map((item) => (
                <li key={item.id}>{item.name}: {item.stock_qty} left</li>
              ))}
              {supplies.filter((item) => item.low_stock_level != null && Number(item.quantity) <= Number(item.low_stock_level)).map((item) => (
                <li key={item.id}>{item.name}: {item.quantity} {item.unit} left</li>
              ))}
              {catalog.every((item) => item.low_stock_level == null || item.stock_qty == null || item.stock_qty > item.low_stock_level) && supplies.every((item) => item.low_stock_level == null || Number(item.quantity) > Number(item.low_stock_level)) && (
                <li className="text-brown-soft">No low-stock levels have been reached. Set a low-stock level in Inventory to watch an item.</li>
              )}
            </ul>
          </div>
        </div>
      )}

      {section === "inventory" && (
        <Inventory
          tenantId={tenantId}
          catalog={catalog}
          supplies={supplies}
          history={history}
          onChanged={async () => { await reload(); onCatalogChanged(); }}
          setNotice={setNotice}
          setError={setError}
        />
      )}

      {section === "expenses" && isOwner && (
        <Expenses tenantId={tenantId} expenses={expenses} onChanged={reload} setNotice={setNotice} setError={setError} />
      )}

      {section === "automations" && isOwner && (
        <Automations tenantId={tenantId} automations={automations} runs={runs} onChanged={reload} setNotice={setNotice} setError={setError} />
      )}

      {section === "customers" && (
        <div className="space-y-4">
          <RefillRadarPanel tenantName={tenantName} orders={orders} zones={zones} />
          <Header kicker="People who ordered" title="Customers" text="Built from saved orders. Reorder reminders are only listed for customers who agreed to them." />
          {customers.length === 0 && <p className="text-sm text-brown-soft">No customer orders yet.</p>}
          {customers.map((customer) => {
            const consent = consents.find((row) => phoneKey(row.phone) === phoneKey(customer.phone));
            return (
              <article key={customer.phone} className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-4 sm:p-5">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl">{customer.name}</h3>
                    <p className="text-sm text-brown-soft">{customer.phone} · {customer.orders.length} order(s) · {formatKes(customer.total)}</p>
                  </div>
                  {isOwner && (
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={Boolean(consent?.consented)}
                        onChange={async (event) => {
                          const supabase = createClient();
                          const { error: saveError } = await supabase.from("customer_reminder_consent").upsert({
                            tenant_id: tenantId,
                            phone: phoneKey(customer.phone),
                            customer_name: customer.name,
                            consented: event.target.checked,
                            updated_at: new Date().toISOString(),
                          }, { onConflict: "tenant_id,phone" });
                          if (saveError) setError("Could not save the reminder choice.");
                          else { setNotice("Reminder choice saved."); await reload(); }
                        }}
                      />
                      Agreed to reorder reminders
                    </label>
                  )}
                </div>
                <ul className="mt-3 space-y-1 text-sm">
                  {customer.orders.slice(0, 6).map((order) => (
                    <li key={order.id}>{order.order_code} · {formatKes(order.total_kes)} · {order.order_status.replaceAll("_", " ")} · {when(order.created_at)}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      )}

      {section === "reports" && isOwner && (
        <div className="space-y-4">
          <Header kicker="Money" title="Reports" text="Sales come from saved orders. Expenses come from the Expenses section. Profit is sales minus expenses." />
          <div className="grid sm:grid-cols-3 gap-3">
            <Stat label="Sales from orders" value={formatKes(sales)} />
            <Stat label="Expenses" value={formatKes(expenseTotal)} />
            <Stat label="Profit" value={formatKes(sales - expenseTotal)} />
          </div>
          <p className="text-sm text-brown-soft">Confirmed payments so far: {formatKes(paidSales)}. Cancelled orders are left out of sales.</p>
          <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-5">
            <h3 className="font-display text-xl">Expenses by category</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {EXPENSE_CATEGORIES.map((category) => {
                const total = expenses.filter((e) => e.category === category).reduce((sum, e) => sum + e.amount_kes, 0);
                return <li key={category} className="flex justify-between gap-3"><span>{category}</span><span>{formatKes(total)}</span></li>;
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

function Header({ kicker, title, text }: { kicker: string; title: string; text: string }) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-brown-soft">{kicker}</p>
      <h2 className="font-display text-2xl sm:text-3xl font-normal tracking-[-0.015em] mt-1">{title}</h2>
      <p className="text-sm text-brown-soft mt-1 max-w-2xl">{text}</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-brown/12 bg-[#FFFBF3] p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-brown-soft">{label}</p>
      <p className="font-display text-2xl mt-1">{value}</p>
    </div>
  );
}

function Inventory({
  tenantId, catalog, supplies, history, onChanged, setNotice, setError,
}: {
  tenantId: string;
  catalog: CatalogItem[];
  supplies: Supply[];
  history: StockLog[];
  onChanged: () => Promise<void>;
  setNotice: (v: string | null) => void;
  setError: (v: string | null) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Feed");
  const [unit, setUnit] = useState("bags");
  const [quantity, setQuantity] = useState("");
  const [low, setLow] = useState("");

  return (
    <div className="space-y-5">
      <Header kicker="Stock and supplies" title="Inventory" text="Product counts stay the same as the Daily Stock Board, including photo updates. Farm supplies are kept here." />
      <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] overflow-hidden">
        <div className="px-4 py-3 border-b border-brown/10 font-medium">Products for sale</div>
        <div className="divide-y divide-brown/10">
          {catalog.map((item) => (
            <div key={item.id} className="px-4 py-3 grid sm:grid-cols-[1fr_7rem_8rem] gap-2 items-center text-sm">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-brown-soft">{item.unit}</p>
              </div>
              <p>{item.stock_qty == null ? "Not counted" : item.stock_qty}</p>
              <label className="text-xs text-brown-soft">
                Low at
                <input
                  defaultValue={item.low_stock_level ?? ""}
                  inputMode="numeric"
                  className="mt-1 w-full rounded-lg border border-brown/20 bg-white px-2 py-1.5 text-sm text-brown"
                  onBlur={async (event) => {
                    const raw = event.target.value.trim();
                    const value = raw === "" ? null : Math.max(0, Math.round(Number(raw)));
                    const supabase = createClient();
                    const { error } = await supabase.from("catalog_items").update({ low_stock_level: value }).eq("id", item.id).eq("tenant_id", tenantId);
                    if (error) setError("Could not save the low-stock level.");
                    else { setNotice("Low-stock level saved for " + item.name + "."); await onChanged(); }
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </div>

      <form
        className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-4 sm:p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!name.trim()) return;
          const supabase = createClient();
          const { error } = await supabase.from("farm_supplies").insert({
            tenant_id: tenantId,
            name: name.trim(),
            category: category.trim() || "Supplies",
            unit: unit.trim() || "units",
            quantity: quantity.trim() === "" ? 0 : Math.max(0, Number(quantity)),
            low_stock_level: low.trim() === "" ? null : Math.max(0, Number(low)),
          });
          if (error) setError("Could not add that supply.");
          else {
            setName(""); setQuantity(""); setLow("");
            setNotice("Supply added.");
            await onChanged();
          }
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Supply name" className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit" className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Quantity" inputMode="decimal" className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <input value={low} onChange={(e) => setLow(e.target.value)} placeholder="Low at" inputMode="decimal" className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <button type="submit" className="rounded-full bg-brown text-cream px-4 py-2 text-sm sm:col-span-2 lg:col-span-1">Add supply</button>
      </form>

      <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] divide-y divide-brown/10">
        <div className="px-4 py-3 font-medium">Farm supplies</div>
        {supplies.length === 0 && <p className="px-4 py-4 text-sm text-brown-soft">No supplies recorded yet.</p>}
        {supplies.map((supply) => (
          <div key={supply.id} className="px-4 py-3 grid sm:grid-cols-[1fr_8rem_8rem_auto] gap-2 items-center text-sm">
            <div>
              <p className="font-medium">{supply.name}</p>
              <p className="text-xs text-brown-soft">{supply.category} · {supply.unit}</p>
            </div>
            <input
              defaultValue={supply.quantity}
              inputMode="decimal"
              aria-label={"Quantity for " + supply.name}
              className="rounded-lg border border-brown/20 bg-white px-2 py-1.5"
              onBlur={async (event) => {
                const value = Math.max(0, Number(event.target.value));
                if (!Number.isFinite(value) || value === Number(supply.quantity)) return;
                const supabase = createClient();
                const { error } = await supabase.from("farm_supplies").update({ quantity: value, updated_at: new Date().toISOString() }).eq("id", supply.id).eq("tenant_id", tenantId);
                if (error) setError("Could not update that supply.");
                else { setNotice("Supply updated."); await onChanged(); }
              }}
            />
            <p className="text-brown-soft">{supply.low_stock_level == null ? "No low level" : "Low at " + supply.low_stock_level}</p>
            <button
              type="button"
              className="text-sm underline text-brown-soft"
              onClick={async () => {
                const supabase = createClient();
                const { error } = await supabase.from("farm_supplies").delete().eq("id", supply.id).eq("tenant_id", tenantId);
                if (error) setError("Could not remove that supply.");
                else { setNotice("Supply removed."); await onChanged(); }
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-4 sm:p-5">
        <h3 className="font-display text-xl">Stock history</h3>
        {history.length === 0 && <p className="mt-2 text-sm text-brown-soft">No stock changes recorded yet. Changes from now on will appear here.</p>}
        <ul className="mt-3 space-y-2 text-sm">
          {history.map((row) => (
            <li key={row.id} className="flex flex-wrap justify-between gap-2">
              <span>{row.item_name}: {row.before_qty ?? "—"} → {row.after_qty ?? "—"} · {row.reason}</span>
              <span className="text-brown-soft">{when(row.created_at)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Expenses({
  tenantId, expenses, onChanged, setNotice, setError,
}: {
  tenantId: string;
  expenses: Expense[];
  onChanged: () => Promise<void>;
  setNotice: (v: string | null) => void;
  setError: (v: string | null) => void;
}) {
  const [category, setCategory] = useState("Feed");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const total = expenses.reduce((sum, e) => sum + Number(e.amount_kes || 0), 0);

  return (
    <div className="space-y-5">
      <Header kicker="Money out" title="Expenses" text="Record feed, packaging, transport, and other costs. Totals use only saved expenses." />
      <Stat label="Total expenses" value={formatKes(total)} />
      <form
        className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-4 sm:p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const value = Math.round(Number(amount));
          if (!Number.isFinite(value) || value <= 0) { setError("Enter an amount greater than zero."); return; }
          const supabase = createClient();
          const payload = {
            tenant_id: tenantId,
            category,
            amount_kes: value,
            description: description.trim() || null,
            ...(date ? { spent_on: date } : {}),
          };
          const { error } = editing
            ? await supabase.from("farm_expenses").update(payload).eq("id", editing).eq("tenant_id", tenantId)
            : await supabase.from("farm_expenses").insert(payload);
          if (error) setError("Could not save that expense.");
          else {
            setAmount(""); setDescription(""); setDate(""); setEditing(null);
            setNotice(editing ? "Expense updated." : "Expense saved.");
            await onChanged();
          }
        }}
      >
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm">
          {EXPENSE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount in KSh" inputMode="numeric" className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Note" className="rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm" />
        <button type="submit" className="rounded-full bg-accent px-4 py-2 text-sm font-medium">{editing ? "Save changes" : "Add expense"}</button>
      </form>
      <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] divide-y divide-brown/10">
        {expenses.length === 0 && <p className="px-4 py-4 text-sm text-brown-soft">No expenses recorded yet.</p>}
        {expenses.map((expense) => (
          <div key={expense.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <p className="font-medium">{expense.category} · {formatKes(expense.amount_kes)}</p>
              <p className="text-xs text-brown-soft">{expense.spent_on}{expense.description ? " · " + expense.description : ""}</p>
            </div>
            <div className="flex gap-3">
              <button type="button" className="underline" onClick={() => { setEditing(expense.id); setCategory(expense.category); setAmount(String(expense.amount_kes)); setDescription(expense.description ?? ""); setDate(expense.spent_on); }}>Edit</button>
              <button
                type="button"
                className="underline text-brown-soft"
                onClick={async () => {
                  const supabase = createClient();
                  const { error } = await supabase.from("farm_expenses").delete().eq("id", expense.id).eq("tenant_id", tenantId);
                  if (error) setError("Could not delete that expense.");
                  else { setNotice("Expense deleted."); await onChanged(); }
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Automations({
  tenantId, automations, runs, onChanged, setNotice, setError,
}: {
  tenantId: string;
  automations: Automation[];
  runs: Run[];
  onChanged: () => Promise<void>;
  setNotice: (v: string | null) => void;
  setError: (v: string | null) => void;
}) {
  async function save(key: string, patch: Record<string, unknown>) {
    const response = await fetch("/api/admin/automations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenant_id: tenantId, automation_key: key, ...patch }),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) setError(body.error || "Could not save that setting.");
    else { setNotice("Automation setting saved."); await onChanged(); }
  }

  return (
    <div className="space-y-5">
      <Header kicker="Automatic emails" title="Automations" text="Turn each email on or off, choose the hour and the email address, or send one now. Reorder reminders go to you as a list, and only include customers who agreed. They stay off until you switch them on." />
      <div className="space-y-3">
        {automations.map((item) => (
          <article key={item.automation_key} className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-xl">{LABELS[item.automation_key] ?? item.automation_key}</h3>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={item.enabled} onChange={(event) => void save(item.automation_key, { enabled: event.target.checked })} />
                {item.enabled ? "On" : "Off"}
              </label>
            </div>
            {item.automation_key !== "new_order_email" && (
              <label className="block text-sm">
                Send at
                <select
                  value={item.run_hour}
                  onChange={(event) => void save(item.automation_key, { run_hour: Number(event.target.value) })}
                  className="ml-2 rounded-lg border border-brown/20 bg-white px-2 py-1.5"
                >
                  {Array.from({ length: 24 }, (_, hour) => (
                    <option key={hour} value={hour}>{String(hour).padStart(2, "0")}:00 EAT</option>
                  ))}
                </select>
              </label>
            )}
            {(item.automation_key === "delivery_list" || item.automation_key === "reorder_reminder") && (
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day, index) => {
                  const on = (item.weekdays ?? []).includes(index);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const next = on ? item.weekdays.filter((d) => d !== index) : [...(item.weekdays ?? []), index];
                        void save(item.automation_key, { weekdays: next });
                      }}
                      className={"rounded-full border px-3 py-1 text-xs " + (on ? "bg-brown text-cream border-brown" : "border-brown/20")}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            )}
            <label className="block text-sm">
              Email address
              <input
                defaultValue={item.recipient_email ?? ""}
                className="mt-1 w-full rounded-lg border border-brown/20 bg-white px-3 py-2"
                onBlur={(event) => {
                  if (event.target.value.trim() !== (item.recipient_email ?? "")) void save(item.automation_key, { recipient_email: event.target.value });
                }}
              />
            </label>
            <button
              type="button"
              className="rounded-full border border-brown/25 px-4 py-2 text-sm"
              onClick={async () => {
                const response = await fetch("/api/admin/automations", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ tenant_id: tenantId, automation_key: item.automation_key }),
                });
                const body = (await response.json()) as { detail?: string; error?: string };
                if (!response.ok) setError(body.detail || body.error || "That automation could not run.");
                else setNotice(body.detail || "Automation ran.");
                await onChanged();
              }}
            >
              Send one now
            </button>
          </article>
        ))}
      </div>
      <div className="rounded-2xl border border-brown/12 bg-[#FFFBF3] p-4 sm:p-5">
        <h3 className="font-display text-xl">History</h3>
        {runs.length === 0 && <p className="mt-2 text-sm text-brown-soft">No automation runs recorded yet.</p>}
        <ul className="mt-3 space-y-2 text-sm">
          {runs.map((run) => (
            <li key={run.id} className="flex flex-wrap justify-between gap-2">
              <span>{LABELS[run.automation_key] ?? run.automation_key} · {run.status} · {run.detail}</span>
              <span className="text-brown-soft">{when(run.created_at)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
