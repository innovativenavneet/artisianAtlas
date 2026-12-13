import { useState, type ReactNode } from "react";
import { api, ApiError } from "../api/client.ts";
import { ArtisanAtlasLogo } from "./BrandLogo.tsx";
import type { AuthUser, NotificationItem, Product, Screen } from "../types.ts";

export const SCREENS: { id: Screen; label: string; group: string; protectedRoute?: boolean }[] = [
  { id: "home", label: "Home", group: "Discover" },
  { id: "marketplace", label: "Explore the Craft", group: "Discover" },
  { id: "stories", label: "Objects with Story", group: "Discover" },
  { id: "artisans", label: "Meet Our Artisan Partners", group: "Discover" },
  { id: "sourcing", label: "AI Custom Sourcing", group: "Source" },
  { id: "sourcing-guide", label: "B2B Sourcing Guide", group: "Source" },
  { id: "buyer", label: "Buyer Portal & Orders", group: "Buyer workflow" },
  { id: "quote", label: "Quote Review", group: "Buyer workflow", protectedRoute: true },
  { id: "deposit", label: "Deposit Checkout", group: "Buyer workflow", protectedRoute: true },
  { id: "tracking", label: "Production Tracking", group: "Buyer workflow", protectedRoute: true },
  { id: "invoice", label: "Invoices & Payments", group: "Buyer workflow", protectedRoute: true },
  { id: "shipment", label: "Shipment Tracking", group: "Buyer workflow", protectedRoute: true },
  { id: "review", label: "Submit Workshop Review", group: "Buyer workflow", protectedRoute: true },
  { id: "artisan-dashboard", label: "Artisan Portal", group: "Partner tools" },
  { id: "products", label: "Catalog Studio", group: "Partner tools" },
  { id: "admin", label: "Admin Trade Desk", group: "Partner tools" },
];

export function formatMoney(minor: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: minor % 100 === 0 ? 0 : 2,
    }).format((minor || 0) / 100);
  } catch {
    return `$${((minor || 0) / 100).toFixed(2)}`;
  }
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const FALLBACK_POSITIONS = ["0% 0%", "67% 36%", "27% 62%", "79% 28%"];

export function getProductVisual(product: Product, index = 0): { src: string; objectPosition: string } {
  const firstUrl = product.images?.[0]?.url;
  if (firstUrl && !firstUrl.includes("craft-collection.png")) {
    return { src: firstUrl, objectPosition: "center" };
  }
  const pos = FALLBACK_POSITIONS[index % FALLBACK_POSITIONS.length] ?? "0% 0%";
  return { src: firstUrl || "/assets/craft-collection.png", objectPosition: pos };
}

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.6-7.5a5.5 5.5 0 0 0 1.2-8.9Z" />
    ),
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    bag: (
      <>
        <path d="M6 8h12l1 13H5L6 8Z" />
        <path d="M9 8a3 3 0 0 1 6 0" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    star: <path d="m12 2 3 6 7 .9-5 4.8 1.2 6.8L12 17.3l-6.2 3.2L7 13.7 2 8.9 9 8l3-6Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    upload: (
      <>
        <path d="M12 16V4m0 0L7 9m5-5 5 5" />
        <path d="M5 20h14" />
      </>
    ),
    send: (
      <>
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.2 4.8L18 9l-4.8 1.2L12 15l-1.2-4.8L6 9l4.8-1.2L12 3Z" />
        <path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6L19 16Z" />
      </>
    ),
    box: (
      <>
        <path d="m4 7 8-4 8 4-8 4-8-4Z" />
        <path d="m4 7 8 4 8-4v10l-8 4-8-4V7Z" />
        <path d="M12 11v10" />
      </>
    ),
    card: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18" />
      </>
    ),
    bell: (
      <>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function Button({
  children,
  secondary = false,
  onClick,
  className = "",
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  secondary?: boolean;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${
        secondary
          ? "border border-[#222]/15 bg-white text-[#222] hover:border-[#F1641E]"
          : "bg-[#F1641E] text-white shadow-[0_8px_24px_rgba(241,100,30,.22)] hover:bg-[#d95216]"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function StatusPill({ status }: { status: string }) {
  const upper = status.toUpperCase();
  const tone =
    upper.includes("PAID") ||
    upper.includes("VERIFIED") ||
    upper.includes("DELIVERED") ||
    upper.includes("ACCEPTED") ||
    upper.includes("COMPLETED") ||
    upper.includes("ACTIVE") ||
    upper.includes("CONFIRMED")
      ? "bg-[#DCEFE5] text-[#267153]"
      : upper.includes("PENDING") ||
          upper.includes("AWAITING") ||
          upper.includes("QUOTED") ||
          upper.includes("PRODUCTION") ||
          upper.includes("QUALITY") ||
          upper.includes("TRANSIT") ||
          upper.includes("ASSIGNED")
        ? "bg-[#FFF1E8] text-[#D95216]"
        : upper.includes("DECLINED") ||
            upper.includes("CANCEL") ||
            upper.includes("FAILED") ||
            upper.includes("DISPUTED") ||
            upper.includes("EXPIRED")
          ? "bg-[#FDE8E8] text-[#B91C1C]"
          : "bg-[#F4F4F2] text-[#555]";

  return (
    <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-[11px] font-bold tracking-wide ${tone}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  action,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:mb-7 sm:flex-row sm:items-end sm:justify-between sm:gap-5">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[.18em] text-[#F1641E] sm:mb-2">
            {eyebrow}
          </p>
        )}
        <h2 className="font-heading text-2xl font-bold tracking-[-.04em] sm:text-3xl md:text-4xl">
          {title}
        </h2>
      </div>
      {action && (
        <button
          onClick={onAction}
          className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#F1641E] hover:underline sm:text-[#222] sm:hover:text-[#F1641E]"
        >
          {action}
          <Icon name="arrow" size={17} />
        </button>
      )}
    </div>
  );
}

export function ProductCard({
  product,
  index = 0,
  liked = false,
  onToggleLike,
  onSelect,
}: {
  product: Product;
  index?: number;
  liked?: boolean;
  onToggleLike?: () => void;
  onSelect: () => void;
}) {
  const visual = getProductVisual(product, index);
  const priceLabel = product.maxAmountMinor
    ? `${formatMoney(product.baseAmountMinor, product.currency)}–${formatMoney(product.maxAmountMinor, product.currency)}`
    : formatMoney(product.baseAmountMinor, product.currency);

  return (
    <article
      className="group min-w-0 cursor-pointer rounded-[22px] border border-black/6 bg-white p-3 transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(40,30,20,.07)]"
      onClick={onSelect}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-[#F7F1E8]">
        <img
          src={visual.src}
          alt={product.images?.[0]?.altText || product.name}
          onError={(e) => {
            e.currentTarget.src = "/assets/products/walnut-console.jpg";
          }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          style={{ objectPosition: visual.objectPosition }}
        />
        {onToggleLike && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleLike();
            }}
            aria-label={liked ? "Remove from saved" : "Save product"}
            className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm ${
              liked ? "text-[#F1641E]" : "text-[#222]"
            }`}
          >
            <Icon name="heart" size={18} />
          </button>
        )}
        <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
          {product.customizable && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#222] backdrop-blur">
              CUSTOMIZABLE
            </span>
          )}
          {product.isSample && (
            <span className="rounded-full bg-[#222]/80 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
              SAMPLE ESTIMATE
            </span>
          )}
        </div>
      </div>
      <div className="px-1 pt-3 pb-1">
        <div className="flex items-start justify-between gap-2.5">
          <h3 className="min-w-0 font-heading text-[15px] font-bold leading-snug text-[#222] group-hover:text-[#F1641E]">
            {product.name}
          </h3>
          <strong className="shrink-0 whitespace-nowrap text-sm text-[#222]">{priceLabel}</strong>
        </div>
        <p className="mt-1 truncate text-xs text-[#707070]">
          {product.artisan?.businessName ?? "Artisan Workshop"} ·{" "}
          {product.artisan?.location ?? product.origin ?? "India"}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold text-[#5c5852]">
          <span>Est. B2B · MOQ {product.minOrderQuantity}</span>
          <span>~{product.leadTimeDays ?? product.artisan?.leadTimeDays ?? 30}d lead</span>
        </div>
      </div>
    </article>
  );
}

export function Header({
  currentScreen,
  go,
  openMenu,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  user,
  onOpenAuth,
  onLogout,
  notifications,
  onOpenNotifications,
  briefCount = 0,
}: {
  currentScreen: Screen;
  go: (s: Screen) => void;
  openMenu: () => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: () => void;
  user: AuthUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  notifications: NotificationItem[];
  onOpenNotifications: () => void;
  briefCount?: number;
}) {
  const unreadCount = notifications.filter((n) => !n.readAt).length;
  const dashboardScreen: Screen =
    user?.role === "ADMIN"
      ? "admin"
      : user?.role === "ARTISAN"
        ? "artisan-dashboard"
        : "buyer";

  const navLinks: Array<{ id: Screen; label: string }> = [
    { id: "marketplace", label: "Explore the Craft" },
    { id: "stories", label: "Objects with Story" },
    { id: "artisans", label: "Artisan Partners" },
    { id: "sourcing", label: "Custom Sourcing" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-black/7 bg-[#FFFDF9]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[66px] max-w-[1440px] items-center gap-2.5 px-3.5 sm:h-[74px] sm:gap-4 sm:px-5 lg:gap-6 lg:px-10">
        <button
          onClick={() => go("home")}
          aria-label="Artisan Atlas Home"
          className="min-w-0 shrink-0"
        >
          <ArtisanAtlasLogo size="md" />
        </button>

        <nav className="hidden items-center gap-5 text-sm font-medium xl:gap-6 lg:flex" aria-label="Main navigation">
          {navLinks.map((item) => {
            const active =
              currentScreen === item.id ||
              (item.id === "marketplace" && currentScreen === "product") ||
              (item.id === "artisans" && currentScreen === "artisan");
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={`whitespace-nowrap transition hover:text-[#F1641E] ${
                  active ? "font-bold text-[#F1641E]" : "text-[#222]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            onClick={() => go(user ? dashboardScreen : "buyer")}
            className={`whitespace-nowrap transition hover:text-[#F1641E] ${
              ["buyer", "quote", "deposit", "tracking", "invoice", "shipment", "artisan-dashboard", "admin"].includes(currentScreen)
                ? "font-bold text-[#F1641E]"
                : "text-[#5c5852]"
            }`}
          >
            {user?.role === "ARTISAN"
              ? "Artisan Portal"
              : user?.role === "ADMIN"
                ? "Admin Desk"
                : "Buyer Portal"}
          </button>
        </nav>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="ml-auto hidden max-w-[260px] flex-1 items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 md:flex"
        >
          <Icon name="search" size={16} />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search products, crafts, and Indian regions"
            className="min-w-0 w-full bg-transparent text-sm outline-none"
            placeholder="Search crafts, regions..."
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:ml-0">
          {briefCount > 0 && (
            <button
              onClick={() => go("sourcing")}
              title="Open your Custom Sourcing Brief"
              className="hidden items-center gap-1.5 rounded-full bg-[#FFF1E8] px-3 py-1.5 text-xs font-bold text-[#C94C0D] hover:bg-[#F3D5C0] sm:inline-flex"
            >
              <Icon name="bag" size={14} />
              <span>Brief ({briefCount})</span>
            </button>
          )}

          {user ? (
            <>
              <button
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-black/10 bg-white hover:border-[#F1641E]"
              >
                <Icon name="bell" size={17} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#F1641E] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => go(dashboardScreen)}
                className="hidden rounded-full bg-[#F7F1E8] px-3.5 py-2 text-xs font-bold text-[#222] hover:bg-[#F3D5C0] sm:inline-flex sm:items-center sm:gap-2"
              >
                <span>{user.name.split(" ")[0]}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-[#F1641E]">
                  {user.role}
                </span>
              </button>
              <button
                onClick={onLogout}
                className="hidden text-xs font-semibold text-[#707070] hover:text-[#222] sm:block"
              >
                Sign out
              </button>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="whitespace-nowrap rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold hover:border-[#F1641E] sm:px-3.5 sm:py-2"
            >
              Sign in
            </button>
          )}

          <button
            onClick={openMenu}
            aria-label="Open navigation menu"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#F1641E] sm:gap-2 sm:px-3.5 sm:py-2"
          >
            <Icon name="menu" size={17} />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </div>
      <div className="border-t border-black/5 px-3.5 py-2 md:hidden">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-1.5"
        >
          <Icon name="search" size={15} />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search products, crafts, and Indian regions"
            className="min-w-0 w-full bg-transparent text-sm outline-none"
            placeholder="Search crafts, regions, workshops..."
          />
          {briefCount > 0 && (
            <button
              type="button"
              onClick={() => go("sourcing")}
              className="shrink-0 rounded-full bg-[#FFF1E8] px-2.5 py-1 text-[11px] font-bold text-[#C94C0D] sm:hidden"
            >
              Brief ({briefCount})
            </button>
          )}
        </form>
      </div>
    </header>
  );
}

export function ScreenMenu({
  current,
  user,
  go,
  close,
}: {
  current: Screen;
  user: AuthUser | null;
  go: (s: Screen) => void;
  close: () => void;
}) {
  const groups = [...new Set(SCREENS.map((s) => s.group))];
  return (
    <div className="fixed inset-0 z-50 bg-black/25 backdrop-blur-sm" onClick={close}>
      <aside
        className="ml-auto h-full w-full max-w-md overflow-y-auto bg-[#FFFDF9] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        aria-label="Navigation Drawer"
      >
        <div className="mb-7 flex items-center justify-between">
          <ArtisanAtlasLogo size="sm" />
          <button
            onClick={close}
            aria-label="Close navigation menu"
            className="grid h-10 w-10 place-items-center rounded-full bg-[#F4F4F2]"
          >
            <Icon name="close" />
          </button>
        </div>
        {groups.map((g) => (
          <div key={g} className="mb-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#707070]">{g}</p>
            <div className="grid gap-1">
              {SCREENS.filter((s) => s.group === g).map((s) => {
                const needsGuidedFlow = s.protectedRoute && !user;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      go(s.id);
                      close();
                    }}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-semibold ${
                      current === s.id
                        ? "bg-[#FFF1E8] text-[#D95216]"
                        : "hover:bg-[#F4F4F2]"
                    }`}
                  >
                    <span>
                      {s.label}
                      {needsGuidedFlow && (
                        <span className="ml-2 text-[10px] font-bold uppercase text-[#707070]">
                          (Guided intake)
                        </span>
                      )}
                    </span>
                    <Icon name="chevron" size={16} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </aside>
    </div>
  );
}

export function Footer({ go }: { go: (s: Screen) => void }) {
  return (
    <footer className="border-t border-black/8 bg-[#FFFDF9]">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-10 sm:gap-10 sm:px-5 sm:py-14 md:grid-cols-[1.5fr_repeat(3,1fr)] lg:px-10">
        <div>
          <ArtisanAtlasLogo size="md" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#707070]">
            Artisan Atlas connects international hospitality, design, and retail buyers with Indian craft workshops for bespoke B2B sourcing, milestone visibility, and export delivery.
          </p>
          <p className="mt-3 text-xs text-[#707070]">
            Illustrative catalog prices are indicative B2B estimates until confirmed by a formal quote.
          </p>
        </div>
        <div>
          <p className="font-bold text-[#222]">Discover</p>
          <button onClick={() => go("marketplace")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Explore the Craft
          </button>
          <button onClick={() => go("stories")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Objects with Story
          </button>
          <button onClick={() => go("artisans")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Artisan Partners
          </button>
        </div>
        <div>
          <p className="font-bold text-[#222]">Sourcing & Buyers</p>
          <button onClick={() => go("sourcing")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Start Custom Sourcing
          </button>
          <button onClick={() => go("sourcing-guide")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            B2B Sourcing Guide
          </button>
          <button onClick={() => go("buyer")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Buyer Portal & Orders
          </button>
        </div>
        <div>
          <p className="font-bold text-[#222]">Workshops & Operations</p>
          <button onClick={() => go("artisan-dashboard")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Artisan Portal
          </button>
          <button onClick={() => go("products")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Catalog Studio
          </button>
          <button onClick={() => go("admin")} className="mt-3 block text-sm text-[#707070] hover:text-[#F1641E]">
            Admin Trade Desk
          </button>
        </div>
      </div>
      <div className="border-t border-black/8 px-5 py-5 text-center text-xs text-[#707070]">
        © {new Date().getFullYear()} Artisan Atlas · Indian Craftsmanship, Sourced Globally
      </div>
    </footer>
  );
}

export function AuthModal({
  open,
  contextNotice,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  contextNotice?: string | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<"BUYER" | "ARTISAN">("BUYER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [country, setCountry] = useState("GB");
  const [businessName, setBusinessName] = useState("");
  const [location, setLocation] = useState("Jaipur, Rajasthan, India");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleDemoLogin(demoEmail: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.login(demoEmail, "DemoPass123!");
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Demo sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "login") {
        const res = await api.login(email, password);
        onAuthenticated(res.user);
      } else {
        const res = await api.register({
          email,
          password,
          name,
          role,
          companyName: role === "BUYER" ? companyName : undefined,
          country: role === "BUYER" ? country : undefined,
          businessName: role === "ARTISAN" ? businessName : undefined,
          location: role === "ARTISAN" ? location : undefined,
        });
        onAuthenticated(res.user);
      }
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-3 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[24px] bg-[#FFFDF9] p-5 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
              Artisan Atlas
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold">
              {mode === "login" ? "Sign in to continue" : "Create your account"}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="grid h-9 w-9 place-items-center rounded-full bg-[#F4F4F2]"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {contextNotice && (
          <div className="mt-4 rounded-2xl border border-[#F1641E]/25 bg-[#FFF7F2] px-4 py-3 text-xs font-medium leading-relaxed text-[#9C3B0B]">
            {contextNotice}
          </div>
        )}

        <div className="mt-5 rounded-2xl bg-[#F7F1E8] p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#707070]">
            Quick demo accounts (seeded)
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("buyer@londonhotel.test")}
              className="rounded-xl bg-white px-2.5 py-2 text-xs font-bold hover:border-[#F1641E] hover:text-[#F1641E]"
            >
              Buyer
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("artisan@jaipurcraft.test")}
              className="rounded-xl bg-white px-2.5 py-2 text-xs font-bold hover:border-[#F1641E] hover:text-[#F1641E]"
            >
              Artisan
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("admin@globalcraft.test")}
              className="rounded-xl bg-white px-2.5 py-2 text-xs font-bold hover:border-[#F1641E] hover:text-[#F1641E]"
            >
              Admin
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === "register" && (
            <>
              <div className="grid grid-cols-2 gap-2 rounded-full bg-[#F4F4F2] p-1">
                {(["BUYER", "ARTISAN"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-full py-2 text-xs font-bold ${
                      role === r ? "bg-white text-[#222] shadow-sm" : "text-[#707070]"
                    }`}
                  >
                    {r === "BUYER" ? "International Buyer" : "Indian Artisan"}
                  </button>
                ))}
              </div>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#F1641E]"
              />
              {role === "BUYER" ? (
                <div className="grid grid-cols-[1fr_90px] gap-2">
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Company / Studio name"
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#F1641E]"
                  />
                  <input
                    required
                    maxLength={2}
                    value={country}
                    onChange={(e) => setCountry(e.target.value.toUpperCase())}
                    placeholder="US"
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-center text-sm uppercase outline-none focus:border-[#F1641E]"
                  />
                </div>
              ) : (
                <div className="grid gap-2">
                  <input
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Workshop / Atelier name"
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#F1641E]"
                  />
                  <input
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City, State, India"
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#F1641E]"
                  />
                </div>
              )}
            </>
          )}

          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Work email"
            className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#F1641E]"
          />
          <input
            required
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
            className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#F1641E]"
          />

          {error && (
            <p className="rounded-xl bg-[#FDE8E8] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-[#707070]">
          {mode === "login" ? "New to Artisan Atlas?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError(null);
            }}
            className="font-bold text-[#F1641E]"
          >
            {mode === "login" ? "Register" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}

export function NotificationDrawer({
  open,
  notifications,
  onClose,
  onMarkRead,
}: {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/25 backdrop-blur-sm" onClick={onClose}>
      <aside
        className="ml-auto h-full w-full max-w-md overflow-y-auto bg-[#FFFDF9] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">Inbox</p>
            <h2 className="mt-1 font-heading text-2xl font-bold">Notifications</h2>
          </div>
          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full bg-[#F4F4F2]"
          >
            <Icon name="close" />
          </button>
        </div>
        {notifications.length === 0 ? (
          <p className="rounded-2xl bg-[#F7F1E8] p-5 text-sm text-[#707070]">
            You&apos;re all caught up. Updates on quotes, deposits, milestones, and invoices appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`rounded-2xl border p-4 ${
                  n.readAt ? "border-black/7 bg-white" : "border-[#F1641E]/30 bg-[#FFF7F2]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold">{n.title}</p>
                  {!n.readAt && (
                    <button
                      onClick={() => onMarkRead(n._id)}
                      className="text-[11px] font-bold text-[#F1641E]"
                    >
                      Mark read
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5c5852]">{n.body}</p>
                <p className="mt-2 text-[11px] text-[#707070]">{formatDate(n.createdAt)}</p>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
