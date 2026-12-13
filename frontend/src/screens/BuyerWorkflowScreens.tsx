import { useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "../api/client.ts";
import { Button, formatDate, formatMoney, Icon, StatusPill } from "../components/ui.tsx";
import type {
  AuthUser,
  CreditData,
  Invoice,
  NotificationItem,
  Order,
  PaymentRecord,
  PlanConfig,
  Quote,
  Screen,
  SourcingRequest,
  SubscriptionState,
  UsageSummary,
} from "../types.ts";

export function DashboardShell({
  title,
  role = "Buyer",
  navItems,
  activeTab,
  onSelectTab,
  user,
  children,
}: {
  title: string;
  role?: "Buyer" | "Artisan" | "Admin";
  navItems: string[];
  activeTab: string;
  onSelectTab: (tab: string) => void;
  user: AuthUser | null;
  children: ReactNode;
}) {
  const initials =
    user?.name
      ?.split(" ")
      .map((s) => s[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "GC";

  return (
    <main className="flex min-h-[calc(100vh-72px)] bg-[#F8F8F6]">
      <aside className="hidden w-60 shrink-0 border-r border-black/8 bg-white p-5 lg:block">
        <p className="mb-6 px-3 text-xs font-bold uppercase tracking-[.16em] text-[#707070]">
          {role} portal
        </p>
        {navItems.map((item) => (
          <button
            key={item}
            onClick={() => onSelectTab(item)}
            className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${
              activeTab === item
                ? "bg-[#FFF1E8] text-[#D95216]"
                : "text-[#666] hover:bg-[#F7F1E8]"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-current" />
            {item}
          </button>
        ))}
        <div className="mt-8 rounded-2xl bg-[#DCEFE5] p-4">
          <p className="text-xs font-bold">Need help?</p>
          <p className="mt-1 text-xs text-[#557065]">
            Your trade concierge usually replies in under 2 hours.
          </p>
        </div>
      </aside>
      <section className="min-w-0 flex-1 p-4 sm:p-5 md:p-9">
        <div className="mx-auto max-w-6xl">
          <div className="mb-5 space-y-4 sm:mb-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-[#707070] sm:text-sm">
                  {new Date().toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </p>
                <h1 className="truncate font-heading text-2xl font-bold tracking-[-.04em] sm:text-3xl">
                  {title}
                </h1>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F3D5C0] text-sm font-bold sm:h-11 sm:w-11 sm:text-base">
                {initials}
              </span>
            </div>
            {navItems.length > 1 && (
              <div className="flex w-full min-w-0 gap-1.5 overflow-x-auto pb-1 lg:hidden">
                {navItems.map((item) => (
                  <button
                    key={item}
                    onClick={() => onSelectTab(item)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      activeTab === item ? "bg-[#222] text-white" : "bg-white text-[#555]"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}

function RoleGate({
  user,
  expectedRole,
  onOpenAuth,
  children,
}: {
  user: AuthUser | null;
  expectedRole: "BUYER" | "ARTISAN" | "ADMIN";
  onOpenAuth: () => void;
  children: ReactNode;
}) {
  if (!user) {
    return (
      <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#F7F1E8] px-4 py-10 sm:px-5 sm:py-12">
        <div className="w-full max-w-md rounded-[24px] bg-white p-6 text-center shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
            Sign in required
          </p>
          <h2 className="mt-2 font-heading text-2xl font-bold">
            Access your {expectedRole.toLowerCase()} workspace
          </h2>
          <p className="mt-3 text-sm text-[#707070]">
            Use the quick demo accounts in the sign-in dialog to inspect live MongoDB & Stripe data for this role.
          </p>
          <Button onClick={onOpenAuth} className="mt-6">
            Sign in / Switch account
          </Button>
        </div>
      </main>
    );
  }
  if (user.role !== expectedRole && !(expectedRole === "BUYER" && user.role === "ADMIN")) {
    return (
      <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#F7F1E8] px-4 py-10 sm:px-5 sm:py-12">
        <div className="w-full max-w-md rounded-[24px] bg-white p-6 text-center shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
            Signed in as {user.role}
          </p>
          <h2 className="mt-2 font-heading text-2xl font-bold">
            This portal requires a {expectedRole} account
          </h2>
          <p className="mt-3 text-sm text-[#707070]">
            Switch accounts using the quick demo login selector to view this workflow.
          </p>
          <Button onClick={onOpenAuth} className="mt-6">
            Switch account
          </Button>
        </div>
      </main>
    );
  }
  return <>{children}</>;
}

export function BuyerDashboardScreen({
  user,
  onOpenAuth,
  requests,
  quotes,
  orders,
  invoices,
  notifications,
  onSelectQuote,
  onSelectOrder,
  onRefresh,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  requests: SourcingRequest[];
  quotes: Quote[];
  orders: Order[];
  invoices: Invoice[];
  notifications: NotificationItem[];
  onSelectQuote: (q: Quote) => void;
  onSelectOrder: (o: Order, targetScreen: Screen) => void;
  onRefresh: () => void;
  go: (s: Screen) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [plans, setPlans] = useState<PlanConfig[]>([]);
  const [subState, setSubState] = useState<SubscriptionState | null>(null);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [credits, setCredits] = useState<CreditData | null>(null);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== "BUYER") return;
    Promise.all([
      api.listPlans(),
      api.getSubscription(),
      api.getUsageSummary(),
      api.getCredits(),
    ])
      .then(([p, s, u, c]) => {
        setPlans(p);
        setSubState(s);
        setUsage(u);
        setCredits(c);
      })
      .catch(() => undefined);
  }, [user]);

  async function handleSubscribe(planCode: string) {
    setBusyMsg(`Starting Stripe Checkout for ${planCode}...`);
    setErrMsg(null);
    try {
      const origin = window.location.origin;
      const res = await api.createSubscriptionCheckout(
        planCode,
        `${origin}/?screen=confirmation&billing=success`,
        `${origin}/?screen=buyer`,
      );
      if (res.url) {
        window.location.href = res.url;
      } else {
        setBusyMsg("Checkout session created (no redirect URL returned).");
      }
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Failed to start subscription checkout");
      setBusyMsg(null);
    }
  }

  async function handleScheduleChange(targetPlanCode: string) {
    setBusyMsg(`Scheduling upgrade/change to ${targetPlanCode}...`);
    setErrMsg(null);
    try {
      await api.schedulePlanChange(targetPlanCode);
      const updated = await api.getSubscription();
      setSubState(updated);
      setBusyMsg(`Scheduled plan change to ${targetPlanCode} for next renewal.`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Failed to schedule change");
      setBusyMsg(null);
    }
  }

  async function handleRecordUsage(actionType: "sample_request" | "design_revision" | "quality_inspection") {
    setBusyMsg(`Recording ${actionType.replace("_", " ")} usage event...`);
    setErrMsg(null);
    try {
      await api.recordUsageEvent(actionType, 1, { source: "buyer_portal" });
      const u = await api.getUsageSummary();
      setUsage(u);
      setBusyMsg(`Recorded ${actionType.replace("_", " ")} against current billing period.`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Failed to record usage");
      setBusyMsg(null);
    }
  }

  const totalSpendMinor = orders.reduce((acc, o) => acc + o.totalMinor, 0);
  const pendingQuotesCount = quotes.filter((q) => q.status === "PENDING").length;

  return (
    <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
      <DashboardShell
        title={`Welcome back, ${user?.name.split(" ")[0] ?? "Buyer"}`}
        role="Buyer"
        navItems={["Overview", "Requests", "Quotes", "Orders", "Invoices", "Membership"]}
        activeTab={tab}
        onSelectTab={setTab}
        user={user}
      >
        {busyMsg && (
          <div className="mb-5 rounded-2xl bg-[#DCEFE5] px-4 py-3 text-xs font-semibold text-[#267153]">
            {busyMsg}
          </div>
        )}
        {errMsg && (
          <div className="mb-5 rounded-2xl bg-[#FDE8E8] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
            {errMsg}
          </div>
        )}

        {tab === "Overview" && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Active requests", String(requests.length).padStart(2, "0"), "Sourcing briefs"],
                [
                  "Quotes received",
                  String(quotes.length).padStart(2, "0"),
                  `${pendingQuotesCount} awaiting review`,
                ],
                ["Active orders", String(orders.length).padStart(2, "0"), "Tracked production"],
                ["Total sourcing", formatMoney(totalSpendMinor), `Across ${orders.length} orders`],
              ].map((stat, i) => (
                <div key={stat[0]} className="rounded-2xl border border-black/7 bg-white p-5">
                  <p className="text-sm text-[#707070]">{stat[0]}</p>
                  <p className="mt-3 font-heading text-3xl font-bold">{stat[1]}</p>
                  <p
                    className={`mt-2 text-xs font-semibold ${
                      i === 1 ? "text-[#F1641E]" : "text-[#4e846a]"
                    }`}
                  >
                    {stat[2]}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
              <div className="min-w-0 rounded-2xl border border-black/7 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold">Orders & Quotes</h2>
                  <button
                    onClick={() => go("sourcing")}
                    className="text-sm font-bold text-[#F1641E]"
                  >
                    + New sourcing brief
                  </button>
                </div>

                {orders.length === 0 && quotes.length === 0 ? (
                  <p className="mt-5 rounded-xl bg-[#F7F1E8] p-4 text-sm text-[#707070]">
                    No orders yet. Start a custom sourcing brief or review pending quotes.
                  </p>
                ) : (
                  <div className="mt-5 space-y-3">
                    {orders.map((o) => (
                      <button
                        key={o._id}
                        onClick={() =>
                          onSelectOrder(
                            o,
                            !o.depositPaid
                              ? "deposit"
                              : o.status === "SHIPPED" || o.status === "DELIVERED"
                                ? "shipment"
                                : "tracking",
                          )
                        }
                        className="flex w-full flex-col gap-2 rounded-xl border border-black/7 p-4 text-left hover:border-[#F1641E] sm:grid sm:grid-cols-[.8fr_1.1fr_.8fr_auto] sm:items-center sm:gap-3"
                      >
                        <div className="flex items-center justify-between gap-2 sm:contents">
                          <span className="text-xs font-bold text-[#707070]">{o.orderNumber}</span>
                          <span className="sm:order-3">
                            <StatusPill status={o.status} />
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 sm:contents">
                          <strong className="min-w-0 truncate text-sm sm:order-2">
                            {o.items[0]?.description ?? "Custom order"}
                          </strong>
                          <strong className="shrink-0 text-sm sm:order-4">
                            {formatMoney(o.totalMinor, o.currency)}
                          </strong>
                        </div>
                      </button>
                    ))}

                    {quotes
                      .filter((q) => q.status === "PENDING")
                      .map((q) => (
                        <button
                          key={q._id}
                          onClick={() => onSelectQuote(q)}
                          className="flex w-full flex-col gap-2 rounded-xl border border-[#F1641E]/30 bg-[#FFF7F2] p-4 text-left sm:grid sm:grid-cols-[.8fr_1.1fr_.8fr_auto] sm:items-center sm:gap-3"
                        >
                          <div className="flex items-center justify-between gap-2 sm:contents">
                            <span className="text-xs font-bold text-[#C94C0D]">
                              QUOTE #{q._id.slice(-5).toUpperCase()}
                            </span>
                            <span className="sm:order-3">
                              <StatusPill status={q.status} />
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 sm:contents">
                            <strong className="min-w-0 truncate text-sm sm:order-2">
                              {q.lineItems[0]?.description ?? "Custom Quote"}
                            </strong>
                            <strong className="shrink-0 text-sm sm:order-4">
                              {formatMoney(q.totalMinor, q.currency)}
                            </strong>
                          </div>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-black/7 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold">Recent activity</h2>
                  <button onClick={onRefresh} className="text-xs font-bold text-[#707070] hover:text-[#222]">
                    Refresh
                  </button>
                </div>
                <div className="mt-5 space-y-4">
                  {notifications.length === 0 ? (
                    <p className="text-sm text-[#707070]">No recent notifications yet.</p>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div key={n._id} className="flex gap-3">
                        <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#F1641E]" />
                        <div>
                          <p className="text-sm font-semibold">{n.title}</p>
                          <p className="mt-0.5 text-xs text-[#707070]">{formatDate(n.createdAt)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === "Requests" && (
          <div className="rounded-2xl border border-black/7 bg-white p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-xl font-bold">Sourcing requests</h2>
              <Button onClick={() => go("sourcing")}>+ New brief</Button>
            </div>
            <div className="space-y-3">
              {requests.length === 0 ? (
                <div className="rounded-xl bg-[#F7F1E8] p-6 text-center">
                  <p className="font-semibold text-[#222]">No custom sourcing requests yet</p>
                  <p className="mt-1 text-xs text-[#707070]">
                    Describe your project to our AI Sourcing Assistant to create your first structured brief.
                  </p>
                  <Button onClick={() => go("sourcing")} className="mt-4">
                    Start Custom Sourcing
                  </Button>
                </div>
              ) : (
                requests.map((r) => (
                  <div
                    key={r._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/8 p-4"
                  >
                    <div>
                      <p className="font-bold">{r.title}</p>
                      <p className="mt-1 text-xs text-[#707070]">
                        {r.productType} · {r.quantity} pcs · Target{" "}
                        {formatMoney(r.targetBudgetMinor, r.currency)} · {r.destinationCountry}
                      </p>
                    </div>
                    <StatusPill status={r.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "Quotes" && (
          <div className="rounded-2xl border border-black/7 bg-white p-6">
            <h2 className="mb-5 font-heading text-xl font-bold">Commercial quotes</h2>
            <div className="space-y-3">
              {quotes.length === 0 ? (
                <p className="text-sm text-[#707070]">No quotes issued yet.</p>
              ) : (
                quotes.map((q) => (
                  <button
                    key={q._id}
                    onClick={() => onSelectQuote(q)}
                    className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border border-black/8 p-4 text-left hover:border-[#F1641E]"
                  >
                    <div>
                      <p className="font-bold">
                        Quote #{q._id.slice(-6).toUpperCase()} ·{" "}
                        {q.lineItems[0]?.description ?? "Custom order"}
                      </p>
                      <p className="mt-1 text-xs text-[#707070]">
                        Expires {formatDate(q.expiresAt)} · {q.depositPercent}% deposit
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill status={q.status} />
                      <strong>{formatMoney(q.totalMinor, q.currency)}</strong>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "Orders" && (
          <div className="rounded-2xl border border-black/7 bg-white p-6">
            <h2 className="mb-5 font-heading text-xl font-bold">Your orders</h2>
            <div className="space-y-3">
              {orders.length === 0 ? (
                <div className="rounded-xl bg-[#F7F1E8] p-6 text-center">
                  <p className="font-semibold text-[#222]">No active orders yet</p>
                  <p className="mt-1 text-xs text-[#707070]">
                    Once you accept a commercial quote and authorize the deposit, your production milestones and shipments appear here.
                  </p>
                  <Button secondary onClick={() => go("marketplace")} className="mt-4">
                    Explore the Craft
                  </Button>
                </div>
              ) : (
                orders.map((o) => (
                  <div
                    key={o._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/8 p-4"
                  >
                    <div>
                      <p className="font-bold">
                        {o.orderNumber} · {o.items[0]?.description}
                      </p>
                      <p className="mt-1 text-xs text-[#707070]">
                        Paid {formatMoney(o.amountPaidMinor, o.currency)} of{" "}
                        {formatMoney(o.totalMinor, o.currency)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={o.status} />
                      {!o.depositPaid && (
                        <Button onClick={() => onSelectOrder(o, "deposit")}>Pay deposit</Button>
                      )}
                      <Button secondary onClick={() => onSelectOrder(o, "tracking")}>
                        Track
                      </Button>
                      <Button secondary onClick={() => onSelectOrder(o, "invoice")}>
                        Invoices
                      </Button>
                      {(o.status === "SHIPPED" || o.status === "DELIVERED") && (
                        <Button secondary onClick={() => onSelectOrder(o, "shipment")}>
                          Shipment
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "Invoices" && (
          <div className="rounded-2xl border border-black/7 bg-white p-4 sm:p-6">
            <h2 className="mb-5 font-heading text-xl font-bold">Stripe invoices</h2>
            {invoices.length === 0 ? (
              <p className="text-sm text-[#707070]">No milestone or final invoices issued yet.</p>
            ) : (
              <div className="space-y-3">
                {invoices.map((inv) => (
                  <div
                    key={inv._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/8 p-4"
                  >
                    <div className="min-w-0">
                      <p className="break-all font-bold">
                        {inv.invoiceType} Invoice · {inv.stripeInvoiceId}
                      </p>
                      <p className="mt-1 text-xs text-[#707070]">
                        Due {formatDate(inv.dueDate)} · {formatMoney(inv.amountMinor, inv.currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill status={inv.status} />
                      {inv.hostedInvoiceUrl && (
                        <a
                          href={inv.hostedInvoiceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white"
                        >
                          Pay on Stripe
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "Membership" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-black/7 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#F1641E]">
                    Stripe Billing Membership
                  </p>
                  <h2 className="mt-1 font-heading text-2xl font-bold">
                    {subState?.plan?.name ?? "No active sourcing plan"}
                  </h2>
                  {subState?.subscription && (
                    <p className="mt-1 text-xs text-[#707070]">
                      Status: {subState.subscription.status} · Renews{" "}
                      {formatDate(subState.subscription.currentPeriodEnd)}
                    </p>
                  )}
                  {subState?.schedule && (
                    <p className="mt-1 text-xs font-semibold text-[#267153]">
                      Scheduled plan change active ({subState.schedule.stripeScheduleId})
                    </p>
                  )}
                </div>
                {credits && (
                  <div className="w-full rounded-2xl bg-[#DCEFE5] px-5 py-3 sm:w-auto sm:text-right">
                    <p className="text-xs font-bold text-[#267153]">Metered billing credits</p>
                    <p className="font-heading text-2xl font-bold text-[#267153]">
                      {formatMoney(credits.activeBalanceMinor)}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {plans.map((p) => {
                  const isCurrent = subState?.subscription?.planCode === p.code;
                  return (
                    <div
                      key={p._id}
                      className={`rounded-2xl border p-5 ${
                        isCurrent ? "border-[#F1641E] bg-[#FFF7F2]" : "border-black/10"
                      }`}
                    >
                      <p className="font-heading text-lg font-bold">{p.name}</p>
                      <p className="mt-2 font-heading text-3xl font-bold">
                        {formatMoney(p.monthlyAmountMinor, p.currency)}
                        <span className="text-xs font-normal text-[#707070]"> / mo</span>
                      </p>
                      <ul className="mt-4 space-y-1.5 text-xs text-[#555]">
                        <li>• {p.sampleAllowance} sample requests included</li>
                        <li>• {p.revisionAllowance} design revisions included</li>
                        <li>• {p.inspectionAllowance} QC inspections included</li>
                      </ul>
                      <div className="mt-5">
                        {isCurrent ? (
                          <span className="inline-block rounded-full bg-[#DCEFE5] px-3 py-1.5 text-xs font-bold text-[#267153]">
                            Current plan
                          </span>
                        ) : subState?.subscription?.status === "active" ? (
                          <Button
                            secondary
                            onClick={() => handleScheduleChange(p.code)}
                            className="w-full"
                          >
                            Schedule switch
                          </Button>
                        ) : (
                          <Button onClick={() => handleSubscribe(p.code)} className="w-full">
                            Subscribe with Stripe
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {usage && (
              <div className="rounded-2xl border border-black/7 bg-white p-6">
                <h3 className="font-heading text-xl font-bold">
                  Metered usage & plan allowances
                </h3>
                {!usage.hasActiveSubscription ? (
                  <p className="mt-2 text-sm text-[#707070]">
                    Subscribe to a plan above to unlock included sample requests, design revisions, and metered QC inspections.
                  </p>
                ) : (
                  <div className="mt-5 grid gap-4 md:grid-cols-3">
                    {(
                      [
                        ["sample_request", "Sample requests"],
                        ["design_revision", "Design revisions"],
                        ["quality_inspection", "QC inspections"],
                      ] as const
                    ).map(([key, label]) => {
                      const bucket = usage.allowances[key];
                      return (
                        <div key={key} className="rounded-xl bg-[#F7F1E8] p-4">
                          <p className="text-sm font-bold">{label}</p>
                          <p className="mt-2 text-xs text-[#555]">
                            Used {bucket?.usedTotal ?? 0} of {bucket?.includedAllowance ?? 0} included
                            {(bucket?.billableOverageUnits ?? 0) > 0 &&
                              ` · ${bucket?.billableOverageUnits} overage metered`}
                          </p>
                          <Button
                            secondary
                            onClick={() => handleRecordUsage(key)}
                            className="mt-3 w-full py-2 text-xs"
                          >
                            + Record 1 {label.toLowerCase().slice(0, -1)}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </DashboardShell>
    </RoleGate>
  );
}

export function QuoteScreen({
  user,
  onOpenAuth,
  quote,
  onAccepted,
  onDeclined,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  quote: Quote | null;
  onAccepted: (order: Order, updatedQuote: Quote) => void;
  onDeclined: (updatedQuote: Quote) => void;
  go: (s: Screen) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!quote) {
    return (
      <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
        <main className="mx-auto max-w-4xl px-5 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold">No quote selected</h1>
          <p className="mt-2 text-sm text-[#707070]">
            Select a quote from your Buyer Dashboard to review itemized pricing.
          </p>
          <Button onClick={() => go("buyer")} className="mt-6">
            Go to Buyer Dashboard
          </Button>
        </main>
      </RoleGate>
    );
  }

  const depositMinor = Math.round((quote.totalMinor * quote.depositPercent) / 100);
  const artisanName =
    quote.assignedArtisanId && typeof quote.assignedArtisanId === "object"
      ? quote.assignedArtisanId.businessName
      : "Verified Artisan Atlas Workshop";

  async function handleAccept() {
    if (!quote) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.acceptQuote(quote._id);
      onAccepted(res.order, res.quote);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to accept quote");
    } finally {
      setBusy(false);
    }
  }

  async function handleDecline() {
    if (!quote) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.declineQuote(quote._id, "Revision requested via buyer portal");
      onDeclined(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to decline quote");
    } finally {
      setBusy(false);
    }
  }

  return (
    <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
      <DashboardShell
        title={`Quote #${quote._id.slice(-6).toUpperCase()}`}
        role="Buyer"
        navItems={["Quote review"]}
        activeTab="Quote review"
        onSelectTab={() => go("buyer")}
        user={user}
      >
        <button onClick={() => go("buyer")} className="mb-5 text-sm font-bold hover:text-[#F1641E]">
          ← Back to Buyer Dashboard
        </button>

        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 rounded-2xl bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/8 pb-6">
              <div className="min-w-0">
                <p className="text-sm text-[#707070]">Assigned workshop</p>
                <h2 className="font-heading text-xl font-bold">{artisanName}</h2>
                <p className="break-all text-sm text-[#707070]">
                  Valid until {formatDate(quote.expiresAt)}
                  {quote.stripeQuoteId ? ` · Stripe Quote ${quote.stripeQuoteId}` : ""}
                </p>
              </div>
              <StatusPill status={quote.status} />
            </div>

            <h3 className="mt-7 font-heading text-lg font-bold">Itemized pricing</h3>
            <div className="mt-4 space-y-3 sm:hidden">
              {quote.lineItems.map((li, i) => (
                <div key={li._id ?? i} className="rounded-xl border border-black/8 p-3.5 text-sm">
                  <p className="font-semibold text-[#222]">{li.description}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#707070]">
                    <span>
                      {li.quantity} × {formatMoney(li.unitAmountMinor, li.currency)}
                    </span>
                    <strong className="text-sm text-[#222]">
                      {formatMoney(li.lineTotalMinor, li.currency)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-[#F7F1E8] text-xs uppercase tracking-wider text-[#707070]">
                  <tr>
                    <th className="p-3">Item</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.lineItems.map((li, i) => (
                    <tr key={li._id ?? i} className="border-b border-black/7">
                      <td className="p-4 font-semibold">{li.description}</td>
                      <td>{li.quantity}</td>
                      <td>{formatMoney(li.unitAmountMinor, li.currency)}</td>
                      <td className="font-bold">{formatMoney(li.lineTotalMinor, li.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-7 rounded-xl bg-[#DCEFE5] p-4">
              <p className="text-sm">
                <strong>Commercial terms:</strong> {quote.terms}
              </p>
            </div>
          </div>

          <aside className="h-fit rounded-2xl bg-white p-6">
            <h3 className="font-heading text-xl font-bold">Quote summary</h3>
            {[
              ["Subtotal", formatMoney(quote.subtotalMinor, quote.currency)],
              ["Shipping", formatMoney(quote.shippingMinor, quote.currency)],
              ["Tax / duties", formatMoney(quote.taxMinor, quote.currency)],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between border-b border-black/7 py-4 text-sm">
                <span className="text-[#707070]">{label}</span>
                <strong>{val}</strong>
              </div>
            ))}
            <div className="flex justify-between py-5">
              <strong>Total</strong>
              <span className="font-heading text-2xl font-bold">
                {formatMoney(quote.totalMinor, quote.currency)}
              </span>
            </div>

            {error && (
              <p className="mb-3 rounded-xl bg-[#FDE8E8] p-3 text-xs font-semibold text-[#B91C1C]">
                {error}
              </p>
            )}

            {quote.status === "PENDING" && (
              <>
                <Button onClick={handleAccept} disabled={busy} className="w-full">
                  {busy ? "Processing..." : "Accept & pay deposit"}
                </Button>
                <Button
                  secondary
                  onClick={handleDecline}
                  disabled={busy}
                  className="mt-3 w-full"
                >
                  Decline / request revision
                </Button>
              </>
            )}
            <p className="mt-5 text-center text-xs text-[#707070]">
              {quote.depositPercent}% deposit · {formatMoney(depositMinor, quote.currency)} due on acceptance
            </p>
          </aside>
        </div>
      </DashboardShell>
    </RoleGate>
  );
}

export function DepositScreen({
  user,
  onOpenAuth,
  order,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  order: Order | null;
  go: (s: Screen) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!order) {
    return (
      <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
        <main className="mx-auto max-w-3xl px-5 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold">Select an order to pay deposit</h1>
          <Button onClick={() => go("buyer")} className="mt-5">
            Back to dashboard
          </Button>
        </main>
      </RoleGate>
    );
  }

  async function handleStartStripeDeposit() {
    if (!order) return;
    setBusy(true);
    setError(null);
    try {
      const origin = window.location.origin;
      const res = await api.createDepositCheckout(
        order._id,
        `${origin}/?screen=confirmation&deposit=success&orderId=${order._id}`,
        `${origin}/?screen=deposit&orderId=${order._id}`,
      );
      if (res.url) {
        window.location.href = res.url;
      } else {
        go("confirmation");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create Stripe Checkout session");
      setBusy(false);
    }
  }

  return (
    <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
      <main className="min-h-[calc(100vh-72px)] bg-[#F7F1E8] px-4 py-7 sm:px-5 sm:py-12">
        <div className="mx-auto max-w-5xl">
          <button onClick={() => go("buyer")} className="mb-5 text-sm font-bold sm:mb-6">
            ← Back to dashboard
          </button>
          <div className="grid overflow-hidden rounded-[22px] bg-white shadow-[0_20px_60px_rgba(40,30,20,.08)] sm:rounded-[24px] lg:grid-cols-[1fr_380px]">
            <div className="min-w-0 p-5 sm:p-7 md:p-10">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
                Secure Stripe deposit
              </p>
              <h1 className="mt-2 font-heading text-2xl font-bold sm:text-3xl">Confirm your order</h1>
              <p className="mt-2 text-sm text-[#707070]">
                Order {order.orderNumber} · {order.items[0]?.description}
              </p>

              <div className="mt-6 space-y-4 sm:mt-8">
                <div className="rounded-xl border-2 border-[#F1641E] bg-[#FFF7F2] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <Icon name="card" />
                    <strong>Hosted Stripe Checkout</strong>
                    <span className="ml-auto text-xs font-bold text-[#C94C0D]">
                      PCI-DSS Level 1
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#5c5852]">
                    Artisan Atlas never handles or stores raw card numbers or CVCs. You will be redirected to Stripe&apos;s hosted checkout page to authorize the manufacturing deposit.
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F1E8] p-5 text-sm">
                  <p className="font-bold">Frozen order snapshot</p>
                  <ul className="mt-2 space-y-1 text-xs text-[#5c5852]">
                    {order.items.map((item, i) => (
                      <li key={i}>
                        • {item.quantity} × {item.description} (
                        {formatMoney(item.lineTotalMinor, order.currency)})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {error && (
                <p className="mt-5 rounded-xl bg-[#FDE8E8] p-3 text-xs font-semibold text-[#B91C1C]">
                  {error}
                </p>
              )}
            </div>

            <aside className="bg-[#222] p-7 text-white md:p-9">
              <p className="text-sm text-white/60">Deposit due today</p>
              <p className="mt-2 font-heading text-4xl font-bold">
                {formatMoney(order.depositAmountMinor, order.currency)}
              </p>
              <p className="mt-1 text-xs text-white/50">Manufacturing deposit</p>

              <div className="my-7 border-y border-white/10 py-5 text-sm">
                <div className="flex justify-between">
                  <span>Order total</span>
                  <span>{formatMoney(order.totalMinor, order.currency)}</span>
                </div>
                <div className="mt-3 flex justify-between">
                  <span>Already paid</span>
                  <span>{formatMoney(order.amountPaidMinor, order.currency)}</span>
                </div>
                <div className="mt-3 flex justify-between">
                  <span>Artisan Atlas assurance</span>
                  <span>Included</span>
                </div>
              </div>

              {order.depositPaid ? (
                <Button onClick={() => go("tracking")} className="w-full">
                  Deposit paid · Track production
                </Button>
              ) : (
                <Button onClick={handleStartStripeDeposit} disabled={busy} className="w-full">
                  {busy ? "Redirecting to Stripe..." : "Proceed to Stripe Checkout"}
                </Button>
              )}
              <p className="mt-5 text-center text-xs leading-relaxed text-white/50">
                Order status moves to CONFIRMED automatically once Stripe verifies the webhook payment event.
              </p>
            </aside>
          </div>
        </div>
      </main>
    </RoleGate>
  );
}

export function ConfirmationScreen({
  order,
  request,
  billingSuccess,
  demoLocal,
  go,
}: {
  order: Order | null;
  request: SourcingRequest | null;
  billingSuccess?: boolean;
  demoLocal?: boolean;
  go: (s: Screen) => void;
}) {
  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#F7F1E8] px-4 py-8 sm:px-5 sm:py-12">
      <div className="w-full max-w-2xl rounded-[22px] bg-white p-6 text-center shadow-[0_20px_60px_rgba(40,30,20,.08)] sm:rounded-[26px] sm:p-8 md:p-12">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#DCEFE5] text-[#267153] sm:h-20 sm:w-20">
          <Icon name="check" size={38} />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.18em] text-[#F1641E] sm:mt-7">
          {billingSuccess
            ? "Membership active"
            : order
              ? "Order confirmed"
              : demoLocal
                ? "Demo brief saved locally"
                : "Sourcing brief submitted"}
        </p>
        <h1 className="mt-3 font-heading text-2xl font-bold tracking-[-.04em] sm:text-4xl">
          {billingSuccess
            ? "Your sourcing membership is live"
            : order
              ? "Your makers are ready"
              : demoLocal
                ? "Your demo brief is structured"
                : "We've received your brief"}
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-[#707070]">
          {billingSuccess
            ? "Stripe has confirmed your membership checkout. Included sample, revision, and QC allowances are ready."
            : order
              ? `Order ${order.orderNumber} is recorded. Once Stripe confirms your deposit webhook, workshop production begins.`
              : demoLocal
                ? `Demo preview: "${request?.title ?? "Custom project"}" was structured locally because the backend API is currently offline. Connect the backend server to persist briefs and receive live quotes.`
                : `Request "${request?.title ?? "Custom project"}" has been saved. Our trade desk will assign a suitable workshop and prepare an itemized quote.`}
        </p>

        {order && (
          <div className="my-7 grid grid-cols-1 gap-4 rounded-2xl bg-[#F7F1E8] p-5 text-sm sm:my-8 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#707070]">Order</p>
              <strong>{order.orderNumber}</strong>
            </div>
            <div>
              <p className="text-xs text-[#707070]">Total</p>
              <strong>{formatMoney(order.totalMinor, order.currency)}</strong>
            </div>
            <div>
              <p className="text-xs text-[#707070]">Status</p>
              <strong>{order.status.replace(/_/g, " ")}</strong>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {order ? (
            <Button onClick={() => go("tracking")}>
              Track production <Icon name="arrow" size={17} />
            </Button>
          ) : (
            <Button onClick={() => go("buyer")}>
              Open Buyer Dashboard <Icon name="arrow" size={17} />
            </Button>
          )}
          <Button secondary onClick={() => go("marketplace")}>
            Continue browsing
          </Button>
        </div>
      </div>
    </main>
  );
}

const ORDER_STAGES = [
  "AWAITING_DEPOSIT",
  "CONFIRMED",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "AWAITING_FINAL_PAYMENT",
  "READY_TO_SHIP",
  "SHIPPED",
  "DELIVERED",
];

const STAGE_LABELS = [
  "Deposit",
  "Confirmed",
  "Production",
  "Quality Check",
  "Final Payment",
  "Ready to Ship",
  "Shipped",
  "Delivered",
];

export function TrackingScreen({
  user,
  onOpenAuth,
  order,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  order: Order | null;
  go: (s: Screen) => void;
}) {
  const [detail, setDetail] = useState<Order | null>(order);

  useEffect(() => {
    if (!user || !order) return;
    api
      .getOrder(order._id)
      .then((d) => setDetail(d))
      .catch(() => setDetail(order));
  }, [user, order]);

  if (!detail) {
    return (
      <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
        <main className="mx-auto max-w-3xl px-5 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold">No order selected</h1>
          <Button onClick={() => go("buyer")} className="mt-5">
            Select order from dashboard
          </Button>
        </main>
      </RoleGate>
    );
  }

  const stageIdx = Math.max(0, ORDER_STAGES.indexOf(detail.status));
  const milestones = detail.milestones ?? [];
  const latestMilestone = milestones[milestones.length - 1];

  return (
    <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
      <DashboardShell
        title={`Order ${detail.orderNumber}`}
        role="Buyer"
        navItems={["Production tracking"]}
        activeTab="Production tracking"
        onSelectTab={() => go("buyer")}
        user={user}
      >
        <div className="min-w-0 rounded-2xl bg-white p-4 sm:p-6">
          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <p className="text-sm text-[#707070]">
                {detail.items[0]?.description} · {detail.items[0]?.quantity ?? 1} pieces
              </p>
              <h2 className="mt-1 font-heading text-xl font-bold sm:text-2xl">
                {detail.status.replace(/_/g, " ")}
              </h2>
            </div>
            <StatusPill status={detail.status} />
          </div>

          <div className="mt-6 space-y-2.5 sm:hidden">
            {STAGE_LABELS.map((label, i) => (
              <div key={label} className="flex items-center gap-3 text-sm">
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                    i <= stageIdx
                      ? "border-[#F1641E] bg-[#F1641E] text-white"
                      : "border-black/15 bg-white"
                  }`}
                >
                  {i <= stageIdx && <Icon name="check" size={13} />}
                </span>
                <span
                  className={
                    i === stageIdx
                      ? "font-bold text-[#F1641E]"
                      : i < stageIdx
                        ? "font-semibold text-[#222]"
                        : "text-[#707070]"
                  }
                >
                  {label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-10 hidden overflow-x-auto pb-4 sm:block">
            <div className="flex min-w-[780px]">
              {STAGE_LABELS.map((label, i) => (
                <div key={label} className="relative flex-1 text-center">
                  <div
                    className={`absolute left-0 right-0 top-3 h-0.5 ${
                      i <= stageIdx ? "bg-[#F1641E]" : "bg-black/10"
                    }`}
                  />
                  <span
                    className={`relative mx-auto grid h-6 w-6 place-items-center rounded-full border-2 ${
                      i <= stageIdx
                        ? "border-[#F1641E] bg-[#F1641E] text-white"
                        : "border-black/15 bg-white"
                    }`}
                  >
                    {i <= stageIdx && <Icon name="check" size={13} />}
                  </span>
                  <p
                    className={`mt-3 text-[11px] font-semibold ${
                      i === stageIdx ? "text-[#F1641E]" : "text-[#707070]"
                    }`}
                  >
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-2xl bg-white p-6">
            <h2 className="font-heading text-xl font-bold">Production milestones</h2>
            {milestones.length === 0 ? (
              <p className="mt-4 text-sm text-[#707070]">
                No production milestones posted yet. The workshop posts photos and updates as manufacturing progresses.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                {milestones.map((m) => (
                  <div key={m._id} className="rounded-xl border border-black/8 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm">{m.title}</strong>
                      <StatusPill status={m.status} />
                    </div>
                    {m.description && (
                      <p className="mt-2 text-sm text-[#5c5852]">{m.description}</p>
                    )}
                    {m.media.length > 0 && (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {m.media.map((media, idx) => (
                          <img
                            key={idx}
                            src={media.url}
                            alt={media.caption || m.title}
                            className="h-44 w-full rounded-xl object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!latestMilestone && (
              <div className="mt-5 grid grid-cols-1 gap-3 opacity-80 sm:grid-cols-2">
                <img src="/assets/artisan-hero.png" alt="Workshop" className="h-44 w-full rounded-xl object-cover" />
                <img src="/assets/craft-collection.png" alt="Craft" className="h-44 w-full rounded-xl object-cover object-left" />
              </div>
            )}
          </div>

          <aside className="h-fit rounded-2xl bg-white p-6">
            <h2 className="font-heading text-xl font-bold">Order summary</h2>
            {[
              [
                "Workshop",
                detail.artisanProfileId && typeof detail.artisanProfileId === "object"
                  ? detail.artisanProfileId.businessName
                  : "Assigned Workshop",
              ],
              ["Total", formatMoney(detail.totalMinor, detail.currency)],
              ["Paid", formatMoney(detail.amountPaidMinor, detail.currency)],
              [
                "Balance remaining",
                formatMoney(Math.max(0, detail.totalMinor - detail.amountPaidMinor), detail.currency),
              ],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-black/7 py-4 text-sm">
                <span className="text-[#707070]">{k}</span>
                <strong>{v}</strong>
              </div>
            ))}
            <div className="mt-6 space-y-2.5">
              {!detail.depositPaid && (
                <Button onClick={() => go("deposit")} className="w-full">
                  Pay deposit
                </Button>
              )}
              <Button secondary onClick={() => go("invoice")} className="w-full">
                View invoices & payments
              </Button>
              <Button secondary onClick={() => go("shipment")} className="w-full">
                View shipment tracking
              </Button>
            </div>
          </aside>
        </div>
      </DashboardShell>
    </RoleGate>
  );
}

export function InvoiceScreen({
  user,
  onOpenAuth,
  order,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  order: Order | null;
  go: (s: Screen) => void;
}) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  useEffect(() => {
    if (!user || !order) return;
    Promise.all([api.listInvoices(order._id), api.listOrderPayments(order._id)])
      .then(([inv, pay]) => {
        setInvoices(inv);
        setPayments(pay);
      })
      .catch(() => undefined);
  }, [user, order]);

  if (!order) {
    return (
      <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
        <main className="mx-auto max-w-3xl px-5 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold">Select an order first</h1>
          <Button onClick={() => go("buyer")} className="mt-5">
            Back to dashboard
          </Button>
        </main>
      </RoleGate>
    );
  }

  const balanceMinor = Math.max(0, order.totalMinor - order.amountPaidMinor);

  return (
    <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
      <main className="min-h-[calc(100vh-72px)] bg-[#F7F1E8] px-4 py-7 sm:px-5 sm:py-12">
        <div className="mx-auto max-w-5xl">
          <button onClick={() => go("tracking")} className="mb-5 text-sm font-bold sm:mb-6">
            ← Back to production tracking
          </button>

          <div className="grid overflow-hidden rounded-[22px] bg-white shadow-[0_20px_60px_rgba(40,30,20,.08)] sm:rounded-[24px] lg:grid-cols-[1fr_360px]">
            <div className="min-w-0 p-5 sm:p-7 md:p-10">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
                Stripe Hosted Invoices
              </p>
              <h1 className="mt-2 font-heading text-2xl font-bold sm:text-3xl">
                Invoices & payments · {order.orderNumber}
              </h1>

              <div className="mt-7 space-y-3">
                {invoices.length === 0 ? (
                  <p className="rounded-xl bg-[#F7F1E8] p-4 text-sm text-[#707070]">
                    No milestone or final Stripe invoices have been issued yet for this order.
                  </p>
                ) : (
                  invoices.map((inv) => (
                    <div
                      key={inv._id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/10 p-4"
                    >
                      <div className="min-w-0">
                        <p className="break-all font-bold">
                          {inv.invoiceType} Invoice ({inv.stripeInvoiceId})
                        </p>
                        <p className="mt-1 text-xs text-[#707070]">
                          Amount: {formatMoney(inv.amountMinor, inv.currency)} · Due{" "}
                          {formatDate(inv.dueDate)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill status={inv.status} />
                        {inv.hostedInvoiceUrl && (
                          <a
                            href={inv.hostedInvoiceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white"
                          >
                            Pay via Stripe
                          </a>
                        )}
                        {inv.invoicePdfUrl && (
                          <a
                            href={inv.invoicePdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-black/15 px-3 py-2 text-xs font-bold"
                          >
                            PDF
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <h2 className="mt-8 font-heading text-lg font-bold">Verified payment history</h2>
              <div className="mt-3 space-y-2">
                {payments.length === 0 ? (
                  <p className="text-sm text-[#707070]">No payment attempts recorded yet.</p>
                ) : (
                  payments.map((p) => (
                    <div
                      key={p._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F1E8] px-4 py-3 text-sm"
                    >
                      <span>
                        <strong>{p.type}</strong> · {formatDate(p.paidAt ?? p.createdAt)}
                      </span>
                      <div className="flex items-center gap-3">
                        <StatusPill status={p.status} />
                        <strong>{formatMoney(p.amountMinor, p.currency)}</strong>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <aside className="bg-[#222] p-7 text-white md:p-9">
              <p className="text-sm text-white/60">Remaining order balance</p>
              <p className="mt-2 font-heading text-4xl font-bold">
                {formatMoney(balanceMinor, order.currency)}
              </p>
              <div className="my-7 border-y border-white/10 py-5 text-sm">
                <div className="flex justify-between">
                  <span>Order total</span>
                  <span>{formatMoney(order.totalMinor, order.currency)}</span>
                </div>
                <div className="mt-3 flex justify-between">
                  <span>Verified paid</span>
                  <span>{formatMoney(order.amountPaidMinor, order.currency)}</span>
                </div>
              </div>
              <Button onClick={() => go("shipment")} className="w-full">
                View shipment status
              </Button>
            </aside>
          </div>
        </div>
      </main>
    </RoleGate>
  );
}

export function ShipmentScreen({
  user,
  onOpenAuth,
  order,
  onOrderUpdated,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  order: Order | null;
  onOrderUpdated: (o: Order) => void;
  go: (s: Screen) => void;
}) {
  const [detail, setDetail] = useState<Order | null>(order);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !order) return;
    api
      .getOrder(order._id)
      .then((d) => setDetail(d))
      .catch(() => setDetail(order));
  }, [user, order]);

  if (!detail) {
    return (
      <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
        <main className="mx-auto max-w-3xl px-5 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold">Select an order first</h1>
          <Button onClick={() => go("buyer")} className="mt-5">
            Back to dashboard
          </Button>
        </main>
      </RoleGate>
    );
  }

  const shipment = detail.shipments?.[0] ?? null;

  async function handleConfirmDelivery() {
    if (!detail) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.confirmDelivery(detail._id);
      setDetail(updated);
      onOrderUpdated(updated);
      go("review");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not confirm delivery");
    } finally {
      setBusy(false);
    }
  }

  return (
    <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
      <DashboardShell
        title={`Shipment ${detail.orderNumber}`}
        role="Buyer"
        navItems={["Shipment tracking"]}
        activeTab="Shipment tracking"
        onSelectTab={() => go("buyer")}
        user={user}
      >
        <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <div className="min-w-0 rounded-2xl bg-white p-5 sm:p-6">
            {shipment ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <StatusPill status={shipment.status} />
                    <h2 className="mt-4 break-words font-heading text-xl font-bold sm:text-2xl">
                      {shipment.carrier} · {shipment.trackingNumber}
                    </h2>
                    <p className="mt-2 text-sm text-[#707070]">
                      {shipment.isDemoTracking
                        ? "Manual / demo carrier tracking record"
                        : "Carrier tracking"}
                    </p>
                  </div>
                  <Icon name="box" size={32} />
                </div>

                <div className="relative my-10 h-2 rounded-full bg-[#F3D5C0]">
                  <div
                    className="h-2 rounded-full bg-[#F1641E]"
                    style={{
                      width:
                        shipment.status === "DELIVERED"
                          ? "100%"
                          : shipment.status === "IN_TRANSIT"
                            ? "65%"
                            : "35%",
                    }}
                  />
                </div>

                <div className="flex flex-wrap justify-between gap-4 text-sm">
                  <div>
                    <strong>Dispatched</strong>
                    <p className="text-xs text-[#707070]">{formatDate(shipment.dispatchedAt)}</p>
                  </div>
                  <div className="text-right">
                    <strong>Estimated delivery</strong>
                    <p className="text-xs text-[#707070]">
                      {formatDate(shipment.estimatedDeliveryAt)}
                    </p>
                  </div>
                </div>
                {shipment.notes && (
                  <p className="mt-6 rounded-xl bg-[#F7F1E8] p-4 text-sm">{shipment.notes}</p>
                )}
              </>
            ) : (
              <div className="py-8 text-center">
                <p className="font-heading text-xl font-bold">Awaiting dispatch</p>
                <p className="mt-2 text-sm text-[#707070]">
                  Shipment tracking appears here once the full order balance is paid and Artisan Atlas dispatches the consignment.
                </p>
              </div>
            )}
          </div>

          <aside className="rounded-2xl bg-[#F7F1E8] p-6">
            <h3 className="font-heading text-xl font-bold">Delivery details</h3>
            <p className="mt-4 text-sm leading-relaxed">
              <strong>
                {String(detail.shippingAddressSnapshot?.companyName ?? "Buyer Destination")}
              </strong>
              <br />
              Country: {String(detail.shippingAddressSnapshot?.country ?? "INTL")}
            </p>
            <div className="my-6 border-t border-black/8" />
            <p className="text-xs text-[#707070]">Order status: {detail.status}</p>
            {error && (
              <p className="mt-3 rounded-xl bg-[#FDE8E8] p-3 text-xs font-semibold text-[#B91C1C]">
                {error}
              </p>
            )}
            {detail.status === "DELIVERED" ? (
              <Button onClick={() => go("review")} className="mt-6 w-full">
                Leave a workshop review
              </Button>
            ) : (
              <Button
                onClick={handleConfirmDelivery}
                disabled={busy || (detail.status !== "SHIPPED" && detail.status !== "READY_TO_SHIP")}
                className="mt-6 w-full"
              >
                {busy ? "Confirming..." : "Confirm delivery"}
              </Button>
            )}
          </aside>
        </div>
      </DashboardShell>
    </RoleGate>
  );
}

export function ReviewScreen({
  user,
  onOpenAuth,
  orders,
  selectedOrder,
  go,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
  orders: Order[];
  selectedOrder: Order | null;
  go: (s: Screen) => void;
}) {
  const [orderId, setOrderId] = useState(selectedOrder?._id ?? orders[0]?._id ?? "");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await api.uploadFile(file, "reviews");
      setPhotos((prev) => [...prev, uploaded.url]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!orderId) {
      setError("Select an order to review.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.submitReview({ orderId, rating, title, comment, photos });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit review");
    } finally {
      setBusy(false);
    }
  }

  return (
    <RoleGate user={user} expectedRole="BUYER" onOpenAuth={onOpenAuth}>
      <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#F7F1E8] px-4 py-8 sm:px-5 sm:py-12">
        <div className="w-full max-w-2xl rounded-[22px] bg-white p-5 sm:rounded-[24px] sm:p-7 md:p-10">
          {submitted ? (
            <div className="py-8 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#DCEFE5] text-[#267153]">
                <Icon name="check" size={30} />
              </span>
              <h1 className="mt-5 font-heading text-3xl font-bold">Thank you for your review</h1>
              <p className="mt-3 text-sm text-[#707070]">
                Your feedback is published on the workshop profile and helps global buyers source with confidence.
              </p>
              <Button onClick={() => go("buyer")} className="mt-6">
                Return to Buyer Dashboard
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
                Verified buyer review
              </p>
              <h1 className="mt-2 font-heading text-3xl font-bold">How was your experience?</h1>
              <p className="mt-2 text-[#707070]">
                Your feedback helps buyers source confidently and artisans grow globally.
              </p>

              <div className="mt-6">
                <label className="text-sm font-semibold">
                  Order
                  <select
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-black/10 bg-white p-4 text-sm"
                  >
                    {orders.length === 0 && <option value="">No orders found</option>}
                    {orders.map((o) => (
                      <option key={o._id} value={o._id}>
                        {o.orderNumber} — {o.items[0]?.description ?? "Custom order"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="my-7 flex gap-2">
                {[1, 2, 3, 4, 5].map((x) => (
                  <button
                    key={x}
                    type="button"
                    onClick={() => setRating(x)}
                    className={x <= rating ? "fill-[#F1641E] text-[#F1641E]" : "text-black/20"}
                  >
                    <Icon name="star" size={32} />
                  </button>
                ))}
              </div>

              <div className="grid gap-4">
                <label className="text-sm font-semibold">
                  Review title
                  <input
                    required
                    minLength={3}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-black/10 p-4"
                    placeholder="Sum up your experience"
                  />
                </label>
                <label className="text-sm font-semibold">
                  Your review
                  <textarea
                    required
                    minLength={10}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="mt-2 min-h-32 w-full rounded-xl border border-black/10 p-4"
                    placeholder="Tell others about the craft quality, communication, and delivery…"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-black/20 p-5 text-sm font-semibold">
                  <Icon name="upload" />
                  <span>Upload product photos ({photos.length} attached)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {error && (
                <p className="mt-4 rounded-xl bg-[#FDE8E8] p-3 text-xs font-semibold text-[#B91C1C]">
                  {error}
                </p>
              )}

              <Button type="submit" disabled={busy || !orderId} className="mt-7 w-full">
                {busy ? "Submitting..." : "Submit review"}
              </Button>
            </form>
          )}
        </div>
      </main>
    </RoleGate>
  );
}
