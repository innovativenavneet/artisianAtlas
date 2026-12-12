import { useCallback, useEffect, useMemo, useState } from "react";
import { api, getStoredSession } from "./api/client.ts";
import { FloatingAiAssistant } from "./components/FloatingAiAssistant.tsx";
import {
  AuthModal,
  Footer,
  Header,
  NotificationDrawer,
  ScreenMenu,
} from "./components/ui.tsx";
import { mergeCatalogArtisans, mergeCatalogProducts } from "./data/catalog.ts";
import {
  ArtisansScreen,
  HomeScreen,
  MarketplaceScreen,
  ProductDetailScreen,
  SourcingGuideScreen,
  StoriesScreen,
  type SourcingStartContext,
} from "./screens/DiscoverScreens.tsx";
import {
  savePendingSourcingDraft,
  SourcingScreen,
} from "./screens/SourceScreens.tsx";
import {
  BuyerDashboardScreen,
  ConfirmationScreen,
  DepositScreen,
  InvoiceScreen,
  QuoteScreen,
  ReviewScreen,
  ShipmentScreen,
  TrackingScreen,
} from "./screens/BuyerWorkflowScreens.tsx";
import {
  AdminOverviewScreen,
  ArtisanDashboardScreen,
  ProductManagementScreen,
} from "./screens/PartnerScreens.tsx";
import type {
  ArtisanProfile,
  AuthUser,
  Invoice,
  NotificationItem,
  Order,
  Product,
  Quote,
  Screen,
  SourcingRequest,
} from "./types.ts";

const PROTECTED_ORDER_SCREENS: Screen[] = [
  "quote",
  "deposit",
  "tracking",
  "invoice",
  "shipment",
  "review",
  "confirmation",
];

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  const [user, setUser] = useState<AuthUser | null>(() => getStoredSession().user);
  const [apiProducts, setApiProducts] = useState<Product[]>([]);
  const [apiArtisans, setApiArtisans] = useState<ArtisanProfile[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [briefProducts, setBriefProducts] = useState<Product[]>([]);

  const artisans = useMemo(() => mergeCatalogArtisans(apiArtisans), [apiArtisans]);
  const products = useMemo(
    () => mergeCatalogProducts(apiProducts, artisans),
    [apiProducts, artisans],
  );

  const [selectedCategory, setSelectedCategory] = useState("All products");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedArtisan, setSelectedArtisan] = useState<ArtisanProfile | null>(null);
  const [sourcingContext, setSourcingContext] = useState<SourcingStartContext | null>(null);
  const [sourcingRedirectNotice, setSourcingRedirectNotice] = useState<string | null>(null);

  const [requests, setRequests] = useState<SourcingRequest[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [activeQuote, setActiveQuote] = useState<Quote | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [lastRequest, setLastRequest] = useState<SourcingRequest | null>(null);
  const [demoLocalRequest, setDemoLocalRequest] = useState(false);
  const [billingSuccess, setBillingSuccess] = useState(false);

  const go = useCallback(
    (target: Screen, options?: { bypassGuard?: boolean }) => {
      // Legacy "assistant" route always maps to guided AI custom sourcing
      const normalized: Screen = target === "assistant" ? "sourcing" : target;

      if (!options?.bypassGuard && PROTECTED_ORDER_SCREENS.includes(normalized)) {
        if (!user) {
          setSourcingRedirectNotice(
            "Custom quote and order steps require starting with our Guided AI Sourcing Assistant and signing in.",
          );
          setScreen("sourcing");
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        // Prevent entering quote/order screens with zero active context
        if (normalized === "quote" && !activeQuote && quotes.length === 0) {
          setSourcingRedirectNotice(
            "Complete an AI custom sourcing brief first to receive a commercial quote.",
          );
          setScreen("sourcing");
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (
          ["deposit", "tracking", "invoice", "shipment", "review"].includes(normalized) &&
          !activeOrder &&
          orders.length === 0
        ) {
          setSourcingRedirectNotice(
            "Start with a custom sourcing brief and quote acceptance before accessing order steps.",
          );
          setScreen("sourcing");
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (normalized === "confirmation" && !lastRequest && !activeOrder && !billingSuccess) {
          setScreen("sourcing");
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
      }

      if (normalized !== "sourcing") {
        setSourcingRedirectNotice(null);
      }
      setScreen(normalized);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [user, activeQuote, quotes.length, activeOrder, orders.length, lastRequest, billingSuccess],
  );

  const launchCustomSourcing = useCallback(
    (ctx: SourcingStartContext, autoTriggerAuthIfLoggedOut = false) => {
      setSourcingContext(ctx);
      setSourcingRedirectNotice(null);

      if (autoTriggerAuthIfLoggedOut && !user) {
        savePendingSourcingDraft({
          prompt: ctx.initialPrompt,
          context: ctx,
          awaitingAuth: true,
          savedAt: new Date().toISOString(),
        });
        setScreen("sourcing");
        setAuthNotice(
          "Your sourcing prompt is saved! Sign in or create a free buyer account to continue.",
        );
        setAuthOpen(true);
      } else {
        setScreen("sourcing");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [user],
  );

  const loadPublicData = useCallback(async () => {
    try {
      const [prods, arts] = await Promise.all([api.listProducts(), api.listArtisans()]);
      setApiProducts(prods);
      setApiArtisans(arts);
    } catch {
      // Backend might be offline during static preview; centralized sample data covers it
    }
  }, []);

  const loadAuthenticatedData = useCallback(async (activeUser: AuthUser | null) => {
    if (!activeUser) {
      setRequests([]);
      setQuotes([]);
      setOrders([]);
      setInvoices([]);
      setNotifications([]);
      return;
    }

    try {
      const [reqs, ords, notifs] = await Promise.all([
        api.listSourcingRequests().catch(() => []),
        api.listOrders().catch(() => []),
        api.listNotifications().catch(() => []),
      ]);
      setRequests(reqs);
      setOrders(ords);
      setNotifications(notifs);
      if (ords[0]) setActiveOrder((prev) => prev ?? ords[0] ?? null);

      if (activeUser.role === "BUYER" || activeUser.role === "ADMIN") {
        const [qts, invs] = await Promise.all([
          api.listQuotes().catch(() => []),
          api.listInvoices().catch(() => []),
        ]);
        setQuotes(qts);
        setInvoices(invs);
        if (qts[0]) setActiveQuote((prev) => prev ?? qts[0] ?? null);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (!selectedProduct && products[0]) setSelectedProduct(products[0]);
  }, [products, selectedProduct]);

  useEffect(() => {
    if (!selectedArtisan && artisans[0]) setSelectedArtisan(artisans[0]);
  }, [artisans, selectedArtisan]);

  useEffect(() => {
    if (getStoredSession().accessToken) {
      api
        .me()
        .then((fresh) => {
          setUser(fresh);
          loadAuthenticatedData(fresh);
        })
        .catch(() => {
          loadAuthenticatedData(user);
        });
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawTarget = params.get("screen") as Screen | null;
    const isStripeReturn =
      params.get("billing") === "success" || params.get("deposit") === "success";

    if (isStripeReturn) {
      setBillingSuccess(params.get("billing") === "success");
      setScreen("confirmation");
      return;
    }

    if (rawTarget) {
      const target: Screen = rawTarget === "assistant" ? "sourcing" : rawTarget;
      if (PROTECTED_ORDER_SCREENS.includes(target) && !getStoredSession().user) {
        setSourcingRedirectNotice(
          "Protected custom order routes start with our Guided AI Sourcing Assistant.",
        );
        setScreen("sourcing");
      } else {
        setScreen(target);
      }
    }
  }, []);

  function toggleLike(id: string) {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleBriefProduct(product: Product) {
    setBriefProducts((prev) => {
      const exists = prev.some((p) => p._id === product._id);
      if (exists) return prev.filter((p) => p._id !== product._id);
      return [...prev, product];
    });
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    loadAuthenticatedData(null);
    go("home");
  }

  async function handleMarkNotificationRead(id: string) {
    await api.markNotificationRead(id).catch(() => undefined);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)),
    );
  }

  const briefIdSet = useMemo(() => new Set(briefProducts.map((p) => p._id)), [briefProducts]);

  let content: React.ReactNode;
  switch (screen) {
    case "home":
      content = (
        <HomeScreen
          products={products}
          artisans={artisans}
          likedIds={likedIds}
          onToggleLike={toggleLike}
          onSelectCategory={setSelectedCategory}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onSelectArtisan={(a) => {
            setSelectedArtisan(a);
            go("artisan");
          }}
          go={go}
        />
      );
      break;
    case "marketplace":
      content = (
        <MarketplaceScreen
          products={products}
          artisansCount={artisans.length}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          likedIds={likedIds}
          onSelectCategory={setSelectedCategory}
          onSearchChange={setSearchQuery}
          onToggleLike={toggleLike}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onStartCustomSourcing={() => go("sourcing")}
        />
      );
      break;
    case "stories":
      content = (
        <StoriesScreen
          products={products}
          artisans={artisans}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onSelectArtisan={(a) => {
            setSelectedArtisan(a);
            go("artisan");
          }}
          onRequestCustomVersion={(ctx) => launchCustomSourcing(ctx)}
        />
      );
      break;
    case "product":
      content = (
        <ProductDetailScreen
          product={selectedProduct}
          allProducts={products}
          artisans={artisans}
          briefIds={briefIdSet}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onSelectArtisan={(a) => setSelectedArtisan(a)}
          onRequestQuote={(ctx) => launchCustomSourcing(ctx)}
          onCustomizeProduct={(ctx) => launchCustomSourcing(ctx)}
          onToggleBriefItem={toggleBriefProduct}
          go={go}
        />
      );
      break;
    case "artisans":
      content = (
        <ArtisansScreen
          artisans={artisans}
          selectedArtisan={selectedArtisan}
          products={products}
          profileMode={false}
          onSelectArtisan={setSelectedArtisan}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onExploreWorkshopProducts={(cat) => {
            setSelectedCategory("All products");
            setSearchQuery(cat === "All products" ? "" : cat);
            go("marketplace");
          }}
          onSendSourcingRequest={(ctx) => launchCustomSourcing(ctx)}
          go={go}
        />
      );
      break;
    case "artisan":
      content = (
        <ArtisansScreen
          artisans={artisans}
          selectedArtisan={selectedArtisan}
          products={products}
          profileMode
          onSelectArtisan={setSelectedArtisan}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onExploreWorkshopProducts={(cat) => {
            setSelectedCategory("All products");
            setSearchQuery(cat === "All products" ? "" : cat);
            go("marketplace");
          }}
          onSendSourcingRequest={(ctx) => launchCustomSourcing(ctx)}
          go={go}
        />
      );
      break;
    case "sourcing":
    case "assistant":
      content = (
        <SourcingScreen
          user={user}
          startContext={sourcingContext}
          briefProducts={briefProducts}
          allProducts={products}
          redirectNotice={sourcingRedirectNotice}
          onClearBriefProducts={() => setBriefProducts([])}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onRequireAuth={(reason) => {
            setAuthNotice(reason);
            setAuthOpen(true);
          }}
          onCreated={(req, isDemoLocal) => {
            setLastRequest(req);
            setDemoLocalRequest(Boolean(isDemoLocal));
            setRequests((prev) => [req, ...prev]);
            setBillingSuccess(false);
            setActiveOrder(null);
            go("confirmation", { bypassGuard: true });
          }}
        />
      );
      break;
    case "sourcing-guide":
      content = <SourcingGuideScreen go={go} />;
      break;
    case "buyer":
      content = (
        <BuyerDashboardScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          requests={requests}
          quotes={quotes}
          orders={orders}
          invoices={invoices}
          notifications={notifications}
          onSelectQuote={(q) => {
            setActiveQuote(q);
            go("quote", { bypassGuard: true });
          }}
          onSelectOrder={(o, target) => {
            setActiveOrder(o);
            go(target, { bypassGuard: true });
          }}
          onRefresh={() => loadAuthenticatedData(user)}
          go={go}
        />
      );
      break;
    case "quote":
      content = (
        <QuoteScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          quote={activeQuote}
          onAccepted={(order, updatedQuote) => {
            setQuotes((prev) => prev.map((q) => (q._id === updatedQuote._id ? updatedQuote : q)));
            setOrders((prev) => [order, ...prev]);
            setActiveQuote(updatedQuote);
            setActiveOrder(order);
            go("deposit", { bypassGuard: true });
          }}
          onDeclined={(updatedQuote) => {
            setQuotes((prev) => prev.map((q) => (q._id === updatedQuote._id ? updatedQuote : q)));
            setActiveQuote(updatedQuote);
            go("buyer");
          }}
          go={go}
        />
      );
      break;
    case "deposit":
      content = (
        <DepositScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          order={activeOrder}
          go={go}
        />
      );
      break;
    case "confirmation":
      content = (
        <ConfirmationScreen
          order={activeOrder}
          request={lastRequest}
          billingSuccess={billingSuccess}
          demoLocal={demoLocalRequest}
          go={go}
        />
      );
      break;
    case "tracking":
      content = (
        <TrackingScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          order={activeOrder}
          go={go}
        />
      );
      break;
    case "invoice":
      content = (
        <InvoiceScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          order={activeOrder}
          go={go}
        />
      );
      break;
    case "shipment":
      content = (
        <ShipmentScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          order={activeOrder}
          onOrderUpdated={(updated) => {
            setActiveOrder(updated);
            setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
          }}
          go={go}
        />
      );
      break;
    case "review":
      content = (
        <ReviewScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          orders={orders}
          selectedOrder={activeOrder}
          go={go}
        />
      );
      break;
    case "artisan-dashboard":
      content = (
        <ArtisanDashboardScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          go={go}
        />
      );
      break;
    case "products":
      content = (
        <ProductManagementScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          products={products}
          onProductsChanged={loadPublicData}
          go={go}
        />
      );
      break;
    case "admin":
      content = (
        <AdminOverviewScreen
          user={user}
          onOpenAuth={() => {
            setAuthNotice(null);
            setAuthOpen(true);
          }}
          artisans={artisans}
          go={go}
        />
      );
      break;
  }

  const showFooter = [
    "home",
    "marketplace",
    "stories",
    "product",
    "artisans",
    "artisan",
    "sourcing",
    "sourcing-guide",
  ].includes(screen);

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#222]">
      <Header
        currentScreen={screen}
        go={go}
        openMenu={() => setMenuOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => go("marketplace")}
        user={user}
        onOpenAuth={() => {
          setAuthNotice(null);
          setAuthOpen(true);
        }}
        onLogout={handleLogout}
        notifications={notifications}
        onOpenNotifications={() => setNotifOpen(true)}
        briefCount={briefProducts.length}
      />

      {content}

      {showFooter && <Footer go={go} />}

      {menuOpen && (
        <ScreenMenu current={screen} user={user} go={go} close={() => setMenuOpen(false)} />
      )}

      <AuthModal
        open={authOpen}
        contextNotice={authNotice}
        onClose={() => {
          setAuthOpen(false);
          setAuthNotice(null);
        }}
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          setAuthNotice(null);
          loadAuthenticatedData(loggedInUser);

          // Preserve guided AI custom sourcing flow if user was in the middle of it
          if (screen === "sourcing") {
            return;
          }
          if (loggedInUser.role === "ADMIN") go("admin");
          else if (loggedInUser.role === "ARTISAN") go("artisan-dashboard");
          else if (screen === "home") go("buyer");
        }}
      />

      <NotificationDrawer
        open={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={handleMarkNotificationRead}
      />

      <FloatingAiAssistant
        currentScreen={screen}
        selectedProduct={selectedProduct}
        selectedArtisan={selectedArtisan}
        allProducts={products}
        onSelectProduct={(p) => {
          setSelectedProduct(p);
          go("product");
        }}
        onLaunchCustomSourcing={(ctx) => launchCustomSourcing(ctx, true)}
      />
    </div>
  );
}
