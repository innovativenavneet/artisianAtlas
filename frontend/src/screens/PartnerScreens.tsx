import { useEffect, useState } from "react";
import { api, ApiError } from "../api/client.ts";
import {
  Button,
  formatDate,
  formatMoney,
  getProductVisual,
  StatusPill,
} from "../components/ui.tsx";
import { DashboardShell } from "./BuyerWorkflowScreens.tsx";
import type {
  AdminOverview,
  ArtisanProfile,
  AuditLogItem,
  AuthUser,
  Company,
  Order,
  Product,
  Quote,
  Screen,
  SourcingRequest,
} from "../types.ts";

export function ArtisanDashboardScreen({
  user,
  onOpenAuth,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  go: (s: Screen) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [requests, setRequests] = useState<SourcingRequest[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDesc, setMilestoneDesc] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function loadArtisanData() {
    if (!user || (user.role !== "ARTISAN" && user.role !== "ADMIN")) return;
    try {
      const [reqs, ords] = await Promise.all([api.listSourcingRequests(), api.listOrders()]);
      setRequests(reqs);
      setOrders(ords);
      if (ords[0]) {
        const detail = await api.getOrder(ords[0]._id);
        setSelectedOrder(detail);
      }
    } catch {
      // handled
    }
  }

  useEffect(() => {
    loadArtisanData();
  }, [user]);

  if (!user || (user.role !== "ARTISAN" && user.role !== "ADMIN")) {
    return (
      <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#F7F1E8] px-4 py-10 sm:px-5 sm:py-12">
        <div className="w-full max-w-md rounded-[24px] bg-white p-6 text-center shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
            Artisan Portal
          </p>
          <h2 className="mt-2 font-heading text-2xl font-bold">Sign in as an Artisan</h2>
          <p className="mt-2 text-sm text-[#707070]">
            Use the Artisan quick-demo login to manage assigned orders, milestones, and catalog products.
          </p>
          <Button onClick={onOpenAuth} className="mt-6">
            Sign in / Switch account
          </Button>
        </div>
      </main>
    );
  }

  async function handleAcceptOrder(orderId: string) {
    setErr(null);
    try {
      await api.acceptOrderFulfilment(orderId);
      setMsg("Fulfilment accepted.");
      await loadArtisanData();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Failed to accept order");
    }
  }

  async function handleStatus(orderId: string, status: string) {
    setErr(null);
    try {
      await api.updateOrderStatus(orderId, status, "Updated by workshop");
      setMsg(`Order moved to ${status}`);
      await loadArtisanData();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Status update failed");
    }
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrder || !milestoneTitle.trim()) return;
    setErr(null);
    try {
      await api.addOrderMilestone(selectedOrder._id, {
        title: milestoneTitle,
        description: milestoneDesc,
        sequenceOrder: (selectedOrder.milestones?.length ?? 0) + 1,
      });
      setMilestoneTitle("");
      setMilestoneDesc("");
      setMsg("Production milestone posted.");
      const detail = await api.getOrder(selectedOrder._id);
      setSelectedOrder(detail);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Could not add milestone");
    }
  }

  async function handleUploadMilestonePhoto(milestoneId: string, file?: File) {
    if (!file || !selectedOrder) return;
    try {
      const uploaded = await api.uploadFile(file, "milestones");
      await api.addMilestoneMedia(milestoneId, {
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        caption: "Workshop progress evidence",
      });
      setMsg("Progress photo attached.");
      const detail = await api.getOrder(selectedOrder._id);
      setSelectedOrder(detail);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Upload failed");
    }
  }

  const revenueMinor = orders.reduce((acc, o) => acc + o.totalMinor, 0);

  return (
    <DashboardShell
      title={`Good morning, ${user.name.split(" ")[0]}`}
      role="Artisan"
      navItems={["Overview", "Requests", "Orders", "Products"]}
      activeTab={tab}
      onSelectTab={(t) => {
        if (t === "Products") {
          go("products");
        } else {
          setTab(t);
        }
      }}
      user={user}
    >
      {msg && (
        <div className="mb-4 rounded-xl bg-[#DCEFE5] px-4 py-3 text-xs font-semibold text-[#267153]">
          {msg}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-xl bg-[#FDE8E8] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
          {err}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Assigned requests", String(requests.length).padStart(2, "0"), "From Artisan Atlas"],
          ["Active orders", String(orders.length).padStart(2, "0"), "In pipeline"],
          [
            "In production",
            String(orders.filter((o) => o.status === "IN_PRODUCTION").length).padStart(2, "0"),
            "Active benches",
          ],
          ["Order volume", formatMoney(revenueMinor), "Assigned contracts"],
        ].map((x) => (
          <div key={x[0]} className="rounded-2xl bg-white p-5">
            <p className="text-sm text-[#707070]">{x[0]}</p>
            <p className="mt-3 font-heading text-3xl font-bold">{x[1]}</p>
            <p className="mt-2 text-xs font-semibold text-[#267153]">{x[2]}</p>
          </div>
        ))}
      </div>

      {tab !== "Orders" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <div className="min-w-0 rounded-2xl bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-bold">Assigned requests</h2>
              <button onClick={() => go("products")} className="text-sm font-bold text-[#F1641E]">
                Manage catalog →
              </button>
            </div>
            <div className="mt-5 space-y-3">
              {requests.length === 0 ? (
                <p className="text-sm text-[#707070]">No sourcing requests assigned yet.</p>
              ) : (
                requests.map((r) => (
                  <div
                    key={r._id}
                    className="flex flex-col gap-2 rounded-xl border border-black/7 p-4 sm:grid sm:grid-cols-[1fr_.4fr_.4fr] sm:items-center"
                  >
                    <strong className="text-sm">{r.title}</strong>
                    <div className="flex items-center justify-between gap-2 sm:contents">
                      <span className="text-sm text-[#707070]">{r.quantity} pcs</span>
                      <StatusPill status={r.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <aside className="min-w-0 rounded-2xl bg-white p-4 sm:p-5">
            <h2 className="font-heading text-xl font-bold">Assigned orders</h2>
            <div className="mt-4 space-y-3">
              {orders.length === 0 ? (
                <p className="text-sm text-[#707070]">No active orders assigned yet.</p>
              ) : (
                orders.map((o) => (
                  <div key={o._id} className="rounded-xl border border-black/8 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-sm">{o.orderNumber}</strong>
                      <StatusPill status={o.status} />
                    </div>
                    <p className="mt-1 text-xs text-[#707070]">{o.items[0]?.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        secondary
                        onClick={async () => {
                          setSelectedOrder(await api.getOrder(o._id));
                          setTab("Orders");
                        }}
                        className="px-3 py-1.5 text-xs"
                      >
                        Manage milestones
                      </Button>
                      {o.depositPaid && !o.artisanAcceptedAt && (
                        <Button onClick={() => handleAcceptOrder(o._id)} className="px-3 py-1.5 text-xs">
                          Accept fulfilment
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {tab === "Orders" && selectedOrder && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div className="min-w-0 rounded-2xl bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold">
                  {selectedOrder.orderNumber} · Milestones
                </h2>
                <p className="text-xs text-[#707070]">
                  Current status: {selectedOrder.status}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  secondary
                  onClick={() => handleStatus(selectedOrder._id, "IN_PRODUCTION")}
                  className="px-3 py-1.5 text-xs"
                >
                  Start production
                </Button>
                <Button
                  secondary
                  onClick={() => handleStatus(selectedOrder._id, "QUALITY_CHECK")}
                  className="px-3 py-1.5 text-xs"
                >
                  Ready for QC
                </Button>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {(selectedOrder.milestones ?? []).map((m) => (
                <div key={m._id} className="rounded-xl border border-black/8 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-sm">{m.title}</strong>
                    <StatusPill status={m.status} />
                  </div>
                  <p className="mt-1 text-xs text-[#707070]">{m.description}</p>
                  <label className="mt-3 inline-block cursor-pointer rounded-full bg-[#F7F1E8] px-3 py-1.5 text-xs font-bold">
                    + Upload progress photo ({m.media.length})
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleUploadMilestonePhoto(m._id, e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddMilestone} className="h-fit rounded-2xl bg-white p-6">
            <h3 className="font-heading text-lg font-bold">Add production milestone</h3>
            <input
              required
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              placeholder="Milestone title (e.g. Timber Joinery Complete)"
              className="mt-4 w-full rounded-xl border border-black/10 p-3 text-sm"
            />
            <textarea
              value={milestoneDesc}
              onChange={(e) => setMilestoneDesc(e.target.value)}
              placeholder="Workshop notes for buyer..."
              className="mt-3 min-h-24 w-full rounded-xl border border-black/10 p-3 text-sm"
            />
            <Button type="submit" className="mt-4 w-full">
              Post milestone
            </Button>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

export function ProductManagementScreen({
  user,
  onOpenAuth,
  products,
  onProductsChanged,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  products: Product[];
  onProductsChanged: () => void;
  go: (s: Screen) => void;
}) {
  const [filter, setFilter] = useState<"all" | "live" | "draft">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Furniture");
  const [description, setDescription] = useState("");
  const [priceUsd, setPriceUsd] = useState(320);
  const [moq, setMoq] = useState(5);
  const [materials, setMaterials] = useState("Indian Walnut, Brass");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!user || (user.role !== "ARTISAN" && user.role !== "ADMIN")) {
    return (
      <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#F7F1E8] px-4 py-10 sm:px-5 sm:py-12">
        <div className="w-full max-w-md rounded-[24px] bg-white p-6 text-center sm:p-8">
          <h2 className="font-heading text-2xl font-bold">Artisan or Admin access required</h2>
          <Button onClick={onOpenAuth} className="mt-5">
            Sign in / Switch account
          </Button>
        </div>
      </main>
    );
  }

  const scoped =
    user.role === "ARTISAN" && user.artisanProfileId
      ? products.filter((p) => p.artisanProfileId === user.artisanProfileId)
      : products;

  const visible = scoped.filter((p) => {
    if (filter === "live") return p.active;
    if (filter === "draft") return !p.active;
    return true;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const defaultImageByCategory: Record<string, string> = {
      Furniture: "/assets/products/walnut-console.jpg",
      "Rugs & Carpets": "/assets/products/bikaner-wool-rug.jpg",
      Textiles: "/assets/products/chanderi-cushions.jpg",
      Lighting: "/assets/products/brass-table-lamp.jpg",
      Ceramics: "/assets/products/ceramic-vessels.jpg",
      "Wooden Crafts": "/assets/products/rosewood-trays.jpg",
      "Home Décor": "/assets/products/dhokra-wall-art.jpg",
    };
    try {
      await api.createProduct({
        category,
        name,
        description,
        baseAmountMinor: Math.max(100, Math.round(priceUsd * 100)),
        minOrderQuantity: Math.max(1, moq),
        customizable: true,
        materials: materials
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        images: [
          {
            url: defaultImageByCategory[category] ?? "/assets/products/walnut-console.jpg",
            sortOrder: 0,
            altText: name,
          },
        ],
      });
      setShowAdd(false);
      setName("");
      setDescription("");
      onProductsChanged();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Failed to create product");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(p: Product) {
    if (p.active) {
      await api.deactivateProduct(p._id);
    } else {
      await api.updateProduct(p._id, { active: true });
    }
    onProductsChanged();
  }

  return (
    <DashboardShell
      title="Product catalog"
      role={user.role === "ADMIN" ? "Admin" : "Artisan"}
      navItems={["Overview", "Products"]}
      activeTab="Products"
      onSelectTab={(t) => {
        if (t === "Overview") go(user.role === "ADMIN" ? "admin" : "artisan-dashboard");
      }}
      user={user}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            ["all", `All ${scoped.length}`],
            ["live", `Published ${scoped.filter((p) => p.active).length}`],
            ["draft", `Inactive ${scoped.filter((p) => !p.active).length}`],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key as "all" | "live" | "draft")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                filter === key ? "bg-[#222] text-white" : "bg-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? "Close form" : "+ Add product"}
        </Button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="mb-6 rounded-2xl bg-white p-6">
          <h3 className="font-heading text-lg font-bold">New catalog listing</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product name"
              className="rounded-xl border border-black/10 p-3 text-sm"
            />
            <input
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (Furniture, Textiles...)"
              className="rounded-xl border border-black/10 p-3 text-sm"
            />
            <input
              required
              type="number"
              min={1}
              value={priceUsd}
              onChange={(e) => setPriceUsd(Number(e.target.value))}
              placeholder="Price (USD)"
              className="rounded-xl border border-black/10 p-3 text-sm"
            />
            <input
              required
              type="number"
              min={1}
              value={moq}
              onChange={(e) => setMoq(Number(e.target.value))}
              placeholder="Minimum Order Qty"
              className="rounded-xl border border-black/10 p-3 text-sm"
            />
          </div>
          <input
            value={materials}
            onChange={(e) => setMaterials(e.target.value)}
            placeholder="Materials (comma-separated)"
            className="mt-3 w-full rounded-xl border border-black/10 p-3 text-sm"
          />
          <textarea
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Craft description, dimensions, finishing details..."
            className="mt-3 min-h-24 w-full rounded-xl border border-black/10 p-3 text-sm"
          />
          {err && <p className="mt-2 text-xs font-semibold text-[#B91C1C]">{err}</p>}
          <Button type="submit" disabled={busy} className="mt-4">
            {busy ? "Saving..." : "Publish product"}
          </Button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl bg-white">
        <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-black/8 bg-[#F7F1E8] p-4 text-xs font-bold uppercase tracking-wider text-[#707070] md:grid-cols-[1.5fr_.6fr_.6fr_.6fr_auto]">
          <span>Product</span>
          <span className="hidden md:block">Price</span>
          <span className="hidden md:block">MOQ</span>
          <span className="hidden md:block">Status</span>
          <span>Action</span>
        </div>
        {visible.map((p, i) => {
          const visual = getProductVisual(p, i);
          return (
            <div
              key={p._id}
              className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-black/7 p-4 md:grid-cols-[1.5fr_.6fr_.6fr_.6fr_auto]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={visual.src}
                  alt={p.name}
                  className="h-14 w-16 shrink-0 rounded-lg object-cover"
                  style={{ objectPosition: visual.objectPosition }}
                />
                <div className="min-w-0">
                  <strong className="block truncate text-sm">{p.name}</strong>
                  <p className="text-xs text-[#707070]">{p.category}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#5c5852] md:hidden">
                    <span>{formatMoney(p.baseAmountMinor, p.currency)}</span>
                    <span>· MOQ {p.minOrderQuantity}</span>
                    <StatusPill status={p.active ? "LIVE" : "INACTIVE"} />
                  </div>
                </div>
              </div>
              <span className="hidden text-sm font-semibold md:block">
                {formatMoney(p.baseAmountMinor, p.currency)}
              </span>
              <span className="hidden text-sm md:block">{p.minOrderQuantity}</span>
              <span className="hidden md:block">
                <StatusPill status={p.active ? "LIVE" : "INACTIVE"} />
              </span>
              <button
                onClick={() => toggleActive(p)}
                className="text-xs font-bold text-[#F1641E] hover:underline"
              >
                {p.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}

export function AdminOverviewScreen({
  user,
  onOpenAuth,
  artisans,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  artisans: ArtisanProfile[];
  go: (s: Screen) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [requests, setRequests] = useState<SourcingRequest[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [clockId, setClockId] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function loadAdmin() {
    if (!user || user.role !== "ADMIN") return;
    try {
      const [ov, reqs, qts, ords, comps, logs] = await Promise.all([
        api.getAdminOverview(),
        api.listSourcingRequests(),
        api.listQuotes(),
        api.listOrders(),
        api.listAdminCompanies(),
        api.listAuditLogs(),
      ]);
      setOverview(ov);
      setRequests(reqs);
      setQuotes(qts);
      setOrders(ords);
      setCompanies(comps);
      setAuditLogs(logs);
    } catch {
      // handled
    }
  }

  useEffect(() => {
    loadAdmin();
  }, [user]);

  if (!user || user.role !== "ADMIN") {
    return (
      <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#F7F1E8] px-4 py-10 sm:px-5 sm:py-12">
        <div className="w-full max-w-md rounded-[24px] bg-white p-6 text-center shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
            Admin Trade Desk
          </p>
          <h2 className="mt-2 font-heading text-2xl font-bold">Admin sign-in required</h2>
          <p className="mt-2 text-sm text-[#707070]">
            Use the Admin quick-demo button to manage workshop assignments, Stripe Quotes, Invoices, Credits, and Test Clocks.
          </p>
          <Button onClick={onOpenAuth} className="mt-6">
            Sign in as Admin
          </Button>
        </div>
      </main>
    );
  }

  async function handleAssign(reqId: string, artisanId: string) {
    setErr(null);
    try {
      await api.assignArtisan(reqId, artisanId);
      setMsg("Artisan assigned to sourcing request.");
      await loadAdmin();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Assignment failed");
    }
  }

  async function handleQuickQuote(r: SourcingRequest) {
    setErr(null);
    try {
      const unitMinor = Math.max(1000, Math.round((r.targetBudgetMinor || 100000) / Math.max(1, r.quantity)));
      const draft = await api.createQuoteForRequest(r._id, {
        currency: r.currency || "USD",
        shippingMinor: 12000,
        taxMinor: 0,
        depositPercent: 30,
        expiresAt: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
        terms: "FOB Mundra / Nhava Sheva, India; export crating included.",
        lineItems: [
          {
            description: r.title,
            quantity: r.quantity,
            unitAmountMinor: unitMinor,
          },
        ],
      });
      await api.submitQuote(draft._id);
      setMsg(`Quote created & submitted to buyer (${draft._id}).`);
      await loadAdmin();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Quote creation failed");
    }
  }

  async function handleIssueFinalInvoice(orderId: string) {
    setErr(null);
    try {
      const inv = await api.createOrderInvoice(orderId, {
        invoiceType: "FINAL",
        daysUntilDue: 14,
      });
      setMsg(`Final Stripe invoice issued: ${inv.stripeInvoiceId}`);
      await loadAdmin();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Invoice issuance failed");
    }
  }

  async function handleCreateShipment(orderId: string) {
    setErr(null);
    try {
      const s = await api.addShipment(orderId, {
        carrier: "Maersk Line (Demo)",
        trackingNumber: `MRSU-${Math.floor(100000 + Math.random() * 899999)}`,
        status: "DISPATCHED",
        estimatedDeliveryAt: new Date(Date.now() + 18 * 86400 * 1000).toISOString(),
        notes: "Export customs cleared at Mumbai port",
      });
      setMsg(`Shipment dispatched: ${s.trackingNumber}`);
      await loadAdmin();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Shipment failed");
    }
  }

  async function handleGrantCredit(companyId: string) {
    setErr(null);
    try {
      await api.grantCompanyCredit(companyId, {
        amountMinor: 5000,
        currency: "USD",
        category: "promotional",
        name: "Artisan Atlas Onboarding Credit ($50)",
      });
      setMsg("Granted $50 metered billing credit.");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Credit grant failed");
    }
  }

  async function handleCreateClock() {
    setErr(null);
    try {
      const res = await api.createTestClock(
        "Artisan Atlas Demo Clock",
        "STUDIO",
        "testclock@globalcraft.test",
      );
      setClockId(res.testClock.id);
      setMsg(`Created Stripe Test Clock ${res.testClock.id} with active STUDIO subscription.`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Test clock creation failed");
    }
  }

  async function handleAdvanceClock() {
    if (!clockId) return;
    setErr(null);
    try {
      const res = await api.advanceTestClock(clockId, 31);
      setMsg(
        `Advanced clock ${clockId} by 31 days. Invoices inspected: ${res.customers[0]?.invoices?.length ?? 0}.`,
      );
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Clock advance failed");
    }
  }

  return (
    <DashboardShell
      title="Marketplace overview"
      role="Admin"
      navItems={["Overview", "Sourcing & Quotes", "Orders & Shipments", "Stripe Lab", "Audit Logs"]}
      activeTab={tab}
      onSelectTab={setTab}
      user={user}
    >
      {msg && (
        <div className="mb-4 rounded-xl bg-[#DCEFE5] px-4 py-3 text-xs font-semibold text-[#267153]">
          {msg}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-xl bg-[#FDE8E8] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
          {err}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Marketplace GMV", formatMoney(overview?.gmvMinor ?? 0), `${overview?.totalOrders ?? 0} orders`],
          ["Active buyers", String(overview?.totalBuyers ?? 0), "Registered companies"],
          ["Verified artisans", String(overview?.verifiedArtisans ?? 0), `${overview?.totalArtisans ?? 0} total`],
          ["Open requests", String(overview?.openRequests ?? 0), `${overview?.disputedOrders ?? 0} disputes`],
        ].map((x, i) => (
          <div key={x[0]} className="rounded-2xl bg-white p-5">
            <p className="text-sm text-[#707070]">{x[0]}</p>
            <p className="mt-3 font-heading text-3xl font-bold">{x[1]}</p>
            <p className={`mt-2 text-xs font-semibold ${i === 3 ? "text-[#F1641E]" : "text-[#267153]"}`}>
              {x[2]}
            </p>
          </div>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
          <div className="min-w-0 rounded-2xl bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-bold">Recent orders</h2>
              <button onClick={() => go("products")} className="text-sm font-bold text-[#F1641E]">
                Catalog studio →
              </button>
            </div>
            <div className="mt-5 space-y-3">
              {orders.slice(0, 6).map((o) => (
                <div
                  key={o._id}
                  className="flex flex-col gap-2 rounded-xl border border-black/7 p-4 sm:grid sm:grid-cols-[1fr_.5fr_.5fr] sm:items-center"
                >
                  <strong className="text-sm">{o.orderNumber}</strong>
                  <div className="flex items-center justify-between gap-2 sm:contents">
                    <span className="text-sm font-semibold">{formatMoney(o.totalMinor, o.currency)}</span>
                    <StatusPill status={o.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="rounded-2xl bg-white p-5">
            <h2 className="font-heading text-xl font-bold">Platform health</h2>
            <div className="mt-5 space-y-5">
              {[
                ["Quote conversion", overview?.quoteConversionPct ?? 0],
                [
                  "Collection ratio",
                  overview && overview.gmvMinor > 0
                    ? Math.round((overview.collectedMinor / overview.gmvMinor) * 100)
                    : 0,
                ],
                [
                  "Verified workshops",
                  overview && overview.totalArtisans > 0
                    ? Math.round((overview.verifiedArtisans / overview.totalArtisans) * 100)
                    : 100,
                ],
              ].map(([label, pct]) => (
                <div key={String(label)}>
                  <div className="mb-2 flex justify-between text-sm">
                    <strong>{label}</strong>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/8">
                    <div
                      className="h-2 rounded-full bg-[#F1641E]"
                      style={{ width: `${Math.min(100, Number(pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {tab === "Sourcing & Quotes" && (
        <div className="mt-6 space-y-4 rounded-2xl bg-white p-6">
          <h2 className="font-heading text-xl font-bold">Sourcing requests & quotes ({quotes.length} quotes)</h2>
          {requests.map((r) => (
            <div
              key={r._id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/8 p-4"
            >
              <div>
                <p className="font-bold">{r.title}</p>
                <p className="text-xs text-[#707070]">
                  {r.productType} · {r.quantity} pcs · Budget{" "}
                  {formatMoney(r.targetBudgetMinor, r.currency)} · {r.destinationCountry}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={r.status} />
                {!r.assignedArtisanId && artisans[0] && (
                  <Button
                    secondary
                    onClick={() => {
                      const target = artisans[0];
                      if (target) handleAssign(r._id, target._id);
                    }}
                    className="px-3 py-1.5 text-xs"
                  >
                    Assign {artisans[0].businessName.split(" ")[0]}
                  </Button>
                )}
                {(r.status === "OPEN" || r.status === "ASSIGNED") && (
                  <Button onClick={() => handleQuickQuote(r)} className="px-3 py-1.5 text-xs">
                    Issue & submit Stripe quote
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "Orders & Shipments" && (
        <div className="mt-6 space-y-3 rounded-2xl bg-white p-6">
          <h2 className="font-heading text-xl font-bold">Orders, Stripe Invoices & Shipments</h2>
          {orders.map((o) => (
            <div
              key={o._id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/8 p-4"
            >
              <div>
                <p className="font-bold">
                  {o.orderNumber} · {formatMoney(o.amountPaidMinor, o.currency)} /{" "}
                  {formatMoney(o.totalMinor, o.currency)}
                </p>
                <p className="text-xs text-[#707070]">{o.items[0]?.description}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={o.status} />
                {o.amountPaidMinor < o.totalMinor && (
                  <Button
                    secondary
                    onClick={() => handleIssueFinalInvoice(o._id)}
                    className="px-3 py-1.5 text-xs"
                  >
                    Issue final invoice
                  </Button>
                )}
                {o.amountPaidMinor >= o.totalMinor && (
                  <Button onClick={() => handleCreateShipment(o._id)} className="px-3 py-1.5 text-xs">
                    Dispatch shipment
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "Stripe Lab" && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-6">
            <h2 className="font-heading text-xl font-bold">Buyer Billing Credit Grants</h2>
            <div className="mt-4 space-y-3">
              {companies.map((c) => (
                <div
                  key={c._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/8 p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold">{c.name}</p>
                    <p className="text-xs text-[#707070]">{c.country}</p>
                  </div>
                  <Button secondary onClick={() => handleGrantCredit(c._id)} className="px-3 py-1.5 text-xs">
                    Grant $50 credit
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6">
            <h2 className="font-heading text-xl font-bold">Stripe Test Clocks</h2>
            <p className="mt-2 text-xs text-[#707070]">
              Simulate subscription renewals and metered invoice generation in Stripe test mode.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button onClick={handleCreateClock}>Create Test Clock + Sub</Button>
              <Button secondary onClick={handleAdvanceClock} disabled={!clockId}>
                Advance +31 days
              </Button>
            </div>
            {clockId && <p className="mt-3 text-xs font-bold text-[#267153]">Active clock: {clockId}</p>}
          </div>
        </div>
      )}

      {tab === "Audit Logs" && (
        <div className="mt-6 rounded-2xl bg-white p-6">
          <h2 className="mb-4 font-heading text-xl font-bold">Immutable audit trail</h2>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F1E8] px-4 py-3 text-xs"
              >
                <span>
                  <strong>{log.action}</strong> · {log.entityType} ({log.entityId.slice(-6)})
                </span>
                <span className="text-[#707070]">
                  {log.actorRole} · {formatDate(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
