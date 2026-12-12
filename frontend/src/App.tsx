import { useCallback, useEffect, useState } from "react";
import { api, getStoredSession } from "./api/client.ts";
import {
  AuthModal,
  Footer,
  Header,
  NotificationDrawer,
  ScreenMenu,
} from "./components/ui.tsx";
import {
  ArtisansScreen,
  HomeScreen,
  MarketplaceScreen,
  ProductDetailScreen,
} from "./screens/DiscoverScreens.tsx";
import { AssistantScreen, SourcingScreen } from "./screens/SourceScreens.tsx";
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

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [user, setUser] = useState<AuthUser | null>(() => getStoredSession().user);
  const [products, setProducts] = useState<Product[]>([]);
  const [artisans, setArtisans] = useState<ArtisanProfile[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());

  const [selectedCategory, setSelectedCategory] = useState("All products");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedArtisan, setSelectedArtisan] = useState<ArtisanProfile | null>(null);
  const [sourcingPrefill, setSourcingPrefill] = useState<{
    title?: string;
    productType?: string;
    description?: string;
  } | null>(null);

  const [requests, setRequests] = useState<SourcingRequest[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [activeQuote, setActiveQuote] = useState<Quote | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [lastRequest, setLastRequest] = useState<SourcingRequest | null>(null);
  const [billingSuccess, setBillingSuccess] = useState(false);

  const go = useCallback((s: Screen) => {
    setScreen(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [prods, arts] = await Promise.all([api.listProducts(), api.listArtisans()]);
      setProducts(prods);
      setArtisans(arts);
      if (!selectedProduct && prods[0]) setSelectedProduct(prods[0]);
      if (!selectedArtisan && arts[0]) setSelectedArtisan(arts[0]);
    } catch {
      // Backend might be offline during static preview
    }
  }, [selectedArtisan, selectedProduct]);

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
    const targetScreen = params.get("screen") as Screen | null;
    if (params.get("billing") === "success") {
      setBillingSuccess(true);
      setScreen("confirmation");
    } else if (targetScreen) {
      setScreen(targetScreen);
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
        />
      );
      break;
    case "product":
      content = (
        <ProductDetailScreen
          product={selectedProduct}
          artisans={artisans}
          onSelectArtisan={(a) => setSelectedArtisan(a)}
          onStartQuoteForProduct={(p) => {
            setSourcingPrefill({
              title: `Custom order: ${p.name}`,
              productType: p.category,
              description: `Interested in customizing "${p.name}" (${p.materials.join(", ")}).`,
            });
            go("sourcing");
          }}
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
          go={go}
        />
      );
      break;
    case "sourcing":
      content = (
        <SourcingScreen
          user={user}
          prefill={sourcingPrefill}
          onOpenAuth={() => setAuthOpen(true)}
          onCreated={(req) => {
            setLastRequest(req);
            setRequests((prev) => [req, ...prev]);
            setBillingSuccess(false);
            setActiveOrder(null);
            go("confirmation");
          }}
        />
      );
      break;
    case "assistant":
      content = (
        <AssistantScreen
          products={products}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            go("product");
          }}
          onCreateBriefFromAssistant={(prefill) => {
            setSourcingPrefill(prefill);
            go("sourcing");
          }}
        />
      );
      break;
    case "buyer":
      content = (
        <BuyerDashboardScreen
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          requests={requests}
          quotes={quotes}
          orders={orders}
          invoices={invoices}
          notifications={notifications}
          onSelectQuote={(q) => {
            setActiveQuote(q);
            go("quote");
          }}
          onSelectOrder={(o, target) => {
            setActiveOrder(o);
            go(target);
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
          onOpenAuth={() => setAuthOpen(true)}
          quote={activeQuote}
          onAccepted={(order, updatedQuote) => {
            setQuotes((prev) => prev.map((q) => (q._id === updatedQuote._id ? updatedQuote : q)));
            setOrders((prev) => [order, ...prev]);
            setActiveQuote(updatedQuote);
            setActiveOrder(order);
            go("deposit");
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
          onOpenAuth={() => setAuthOpen(true)}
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
          go={go}
        />
      );
      break;
    case "tracking":
      content = (
        <TrackingScreen
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          order={activeOrder}
          go={go}
        />
      );
      break;
    case "invoice":
      content = (
        <InvoiceScreen
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          order={activeOrder}
          go={go}
        />
      );
      break;
    case "shipment":
      content = (
        <ShipmentScreen
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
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
          onOpenAuth={() => setAuthOpen(true)}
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
          onOpenAuth={() => setAuthOpen(true)}
          go={go}
        />
      );
      break;
    case "products":
      content = (
        <ProductManagementScreen
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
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
          onOpenAuth={() => setAuthOpen(true)}
          artisans={artisans}
          go={go}
        />
      );
      break;
  }

  const showFooter = ["home", "marketplace", "product", "artisans", "artisan"].includes(screen);

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#222]">
      <Header
        go={go}
        openMenu={() => setMenuOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => go("marketplace")}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
        notifications={notifications}
        onOpenNotifications={() => setNotifOpen(true)}
      />

      {content}

      {showFooter && <Footer go={go} />}

      {menuOpen && (
        <ScreenMenu current={screen} go={go} close={() => setMenuOpen(false)} />
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          loadAuthenticatedData(loggedInUser);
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
    </div>
  );
}
