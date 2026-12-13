import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client.ts";
import {
  CRAFT_CATEGORIES,
  HOME_CRAFT_CARDS,
  SAMPLE_STORIES,
  SOURCING_GUIDE_STEPS,
} from "../data/catalog.ts";
import {
  Button,
  formatDate,
  formatMoney,
  Icon,
  ProductCard,
  SectionTitle,
  StatusPill,
} from "../components/ui.tsx";
import type { ArtisanProfile, Product, ReviewItem, Screen, StoryObject } from "../types.ts";

export interface SourcingStartContext {
  initialPrompt: string;
  productType?: string;
  title?: string;
  materials?: string;
  dimensions?: string;
  quantity?: number;
  targetUnitBudgetUsd?: number;
  sourceLabel?: string;
}

export function HomeScreen({
  products,
  artisans,
  likedIds,
  onToggleLike,
  onSelectCategory,
  onSelectProduct,
  onSelectArtisan,
  go,
}: {
  products: Product[];
  artisans: ArtisanProfile[];
  likedIds: Set<string>;
  onToggleLike: (id: string) => void;
  onSelectCategory: (cat: string) => void;
  onSelectProduct: (p: Product) => void;
  onSelectArtisan: (a: ArtisanProfile) => void;
  go: (s: Screen) => void;
}) {
  return (
    <main>
      {/* Hero */}
      <section className="mx-auto max-w-[1440px] px-3.5 pt-3 sm:px-4 sm:pt-4 lg:px-8">
        <div className="relative min-h-[460px] overflow-hidden rounded-[22px] bg-[#F7F1E8] sm:min-h-[540px] sm:rounded-[28px] lg:min-h-[610px]">
          <img
            src="/assets/artisan-hero.png"
            alt="Indian artisan carving a wooden piece in a sunlit workshop"
            className="absolute inset-0 h-full w-full object-cover object-[70%_center] sm:object-[65%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFF9EF]/95 via-[#FFF9EF]/88 to-[#FFF9EF]/45 sm:to-transparent" />
          <div className="relative z-10 flex min-h-[460px] max-w-[710px] flex-col justify-center px-5 py-10 sm:min-h-[540px] sm:px-8 sm:py-14 md:px-16 lg:min-h-[610px]">
            <span className="mb-4 w-fit rounded-full border border-[#F1641E]/25 bg-white/85 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[.15em] text-[#C94C0D] backdrop-blur sm:mb-5 sm:px-4 sm:py-2 sm:text-xs sm:tracking-[.18em]">
              Artisan Atlas · Crafted in India
            </span>
            <h1 className="font-heading text-[32px] font-extrabold leading-[1.04] tracking-[-.04em] sm:text-5xl lg:text-7xl">
              Discover Exceptional Indian Craftsmanship
            </h1>
            <p className="mt-4 max-w-[580px] text-sm leading-relaxed text-[#4f4b47] sm:mt-5 sm:text-base md:text-lg">
              Source handcrafted furniture, rugs, lighting, ceramics, and bespoke architectural décor directly from Indian craft workshops with guided AI sourcing.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
              <Button onClick={() => go("marketplace")} className="w-full sm:w-auto">
                Explore the Craft <Icon name="arrow" size={17} />
              </Button>
              <Button secondary onClick={() => go("sourcing")} className="w-full sm:w-auto">
                Start Custom Sourcing
              </Button>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#5c5852] sm:mt-9 sm:gap-6">
              <span>✓ AI-guided B2B brief intake</span>
              <span>✓ Milestone production photos</span>
              <span>✓ Stripe-protected deposits</span>
            </div>
          </div>
        </div>
      </section>

      {/* Explore by Craft */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-5 sm:py-16 lg:px-10">
        <SectionTitle
          eyebrow="Explore by craft"
          title="Made by hands. Built for global spaces."
          action="Explore all crafts"
          onAction={() => {
            onSelectCategory("All products");
            go("marketplace");
          }}
        />
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-3.5 md:grid-cols-4">
          {HOME_CRAFT_CARDS.map((c) => (
            <button
              key={c.label}
              onClick={() => {
                if (c.label === "Custom Manufacturing") {
                  go("sourcing");
                } else {
                  onSelectCategory(c.label);
                  go("marketplace");
                }
              }}
              className={`group flex min-h-28 min-w-0 flex-col justify-between rounded-[20px] p-4 text-left transition hover:-translate-y-1 sm:min-h-32 sm:rounded-[22px] sm:p-5 ${c.tone}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="min-w-0 font-heading text-base font-bold text-[#222] sm:text-lg">{c.label}</span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/80 transition group-hover:bg-[#F1641E] group-hover:text-white">
                  <Icon name="arrow" size={15} />
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#4f4b47] sm:mt-3">{c.subtitle}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Objects with Story Preview */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-5 lg:px-10">
          <SectionTitle
            eyebrow="Curated craft narratives"
            title="Objects with a story"
            action="Read all stories"
            onAction={() => go("stories")}
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {products.slice(0, 4).map((p, idx) => (
              <ProductCard
                key={p._id}
                product={p}
                index={idx}
                liked={likedIds.has(p._id)}
                onToggleLike={() => onToggleLike(p._id)}
                onSelect={() => onSelectProduct(p)}
              />
            ))}
          </div>
          <div className="mt-7 flex justify-center sm:hidden">
            <Button secondary onClick={() => go("stories")} className="w-full">
              Read Objects with Story
            </Button>
          </div>
        </div>
      </section>

      {/* Meet Our Artisan Partners Preview */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-5 sm:py-16 lg:px-10">
        <SectionTitle
          eyebrow="The makers behind the craft"
          title="Meet our artisan partners"
          action="Explore all workshops"
          onAction={() => go("artisans")}
        />
        <div className="grid gap-5 sm:gap-6 md:grid-cols-3">
          {artisans.slice(0, 3).map((a) => (
            <button
              key={a._id}
              onClick={() => onSelectArtisan(a)}
              className="group w-full min-w-0 overflow-hidden rounded-[22px] border border-black/8 bg-white text-left shadow-[0_10px_35px_rgba(40,30,20,.05)] transition hover:-translate-y-0.5"
            >
              <div className="relative h-52 overflow-hidden bg-[#F7F1E8] sm:h-60">
                <img
                  src={a.imageUrl || "/assets/artisans/woodwork-workshop.png"}
                  alt={`${a.businessName} workshop`}
                  onError={(e) => {
                    e.currentTarget.src = "/assets/artisans/woodwork-workshop.png";
                  }}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {a.isSample && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#222]/80 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                    Sample Partner
                  </span>
                )}
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 font-heading text-lg font-bold text-[#222] group-hover:text-[#F1641E] sm:text-xl">
                    {a.businessName}
                  </h3>
                  <span className="shrink-0">
                    <Icon name="arrow" size={18} />
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#707070]">
                  {a.craftSpecialties.slice(0, 2).join(" · ") || "Heritage Craft"} · {a.location}
                </p>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#5c5852]">
                  {a.description}
                </p>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#267153]">
                  Indicative lead time ~{a.leadTimeDays} days
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* How Artisan Atlas Works */}
      <section className="mx-auto max-w-[1440px] px-4 pb-10 sm:px-5 sm:pb-14 lg:px-10">
        <div className="rounded-[22px] border border-black/7 bg-[#FFF9F1] p-5 sm:rounded-[28px] sm:p-7 md:p-11">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
                How B2B sourcing works
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold tracking-[-.04em] sm:text-3xl">
                Structured sourcing from first idea to delivery
              </h2>
            </div>
            <button
              onClick={() => go("sourcing-guide")}
              className="text-sm font-bold text-[#F1641E] hover:underline"
            >
              Read full B2B Sourcing Guide →
            </button>
          </div>
          <div className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {SOURCING_GUIDE_STEPS.map((item) => (
              <div key={item.step} className="rounded-2xl bg-white p-5 shadow-xs">
                <span className="font-heading text-xs font-extrabold tracking-widest text-[#F1641E]">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 font-heading text-base font-bold text-[#222]">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5c5852]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Custom Sourcing CTA Banner */}
      <section className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-5 sm:pb-20 lg:px-10">
        <div className="grid overflow-hidden rounded-[22px] bg-[#DCEFE5] sm:rounded-[28px] md:grid-cols-[1.1fr_.9fr]">
          <div className="p-6 sm:p-8 md:p-14">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#267153]">
              AI-guided custom sourcing
            </p>
            <h2 className="mt-3 font-heading text-2xl font-bold tracking-[-.04em] sm:mt-4 sm:text-3xl md:text-5xl">
              Can&apos;t find the exact spec? Describe it to our AI.
            </h2>
            <p className="mt-4 max-w-xl text-sm text-[#3f594d] sm:mt-5 sm:text-base">
              Tell our AI Sourcing Assistant what you&apos;re building in plain English. We translate your brief into structured dimensions, materials, and workshop matches for formal quoting.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap">
              <Button onClick={() => go("sourcing")} className="w-full sm:w-auto">
                Start Custom Sourcing <Icon name="arrow" size={17} />
              </Button>
              <Button secondary onClick={() => go("sourcing-guide")} className="w-full sm:w-auto">
                How quoting works
              </Button>
            </div>
          </div>
          <div
            className="min-h-52 bg-cover bg-center sm:min-h-72"
            style={{ backgroundImage: "url('/assets/artisans/textile-workshop.jpg')" }}
            role="img"
            aria-label="Indian artisan block-printing workshop"
          />
        </div>
      </section>
    </main>
  );
}

export function MarketplaceScreen({
  products,
  artisansCount,
  selectedCategory,
  searchQuery,
  likedIds,
  onSelectCategory,
  onSearchChange,
  onToggleLike,
  onSelectProduct,
  onStartCustomSourcing,
}: {
  products: Product[];
  artisansCount: number;
  selectedCategory: string;
  searchQuery: string;
  likedIds: Set<string>;
  onSelectCategory: (cat: string) => void;
  onSearchChange: (val: string) => void;
  onToggleLike: (id: string) => void;
  onSelectProduct: (p: Product) => void;
  onStartCustomSourcing: () => void;
}) {
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "moq_asc">("featured");
  const [customOnly, setCustomOnly] = useState(false);
  const [maxMoq, setMaxMoq] = useState<number | null>(null);
  const [selectedOrigin, setSelectedOrigin] = useState("All regions");
  const [openFilter, setOpenFilter] = useState<string | null>("Customization");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (customOnly ? 1 : 0) + (maxMoq !== null ? 1 : 0) + (selectedOrigin !== "All regions" ? 1 : 0);

  const origins = useMemo(() => {
    const regions = new Set<string>();
    products.forEach((p) => {
      const loc = p.origin || p.artisan?.location;
      if (loc) {
        const city = loc.split(",")[0]?.trim();
        if (city) regions.add(city);
      }
    });
    return ["All regions", ...Array.from(regions)];
  }, [products]);

  const filtered = products
    .filter((p) => {
      if (
        selectedCategory !== "All products" &&
        !p.category.toLowerCase().includes(selectedCategory.toLowerCase())
      ) {
        return false;
      }
      if (customOnly && !p.customizable) return false;
      if (maxMoq !== null && p.minOrderQuantity > maxMoq) return false;
      if (selectedOrigin !== "All regions") {
        const loc = `${p.origin ?? ""} ${p.artisan?.location ?? ""}`.toLowerCase();
        if (!loc.includes(selectedOrigin.toLowerCase())) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.name} ${p.category} ${p.description} ${p.artisan?.businessName ?? ""} ${p.artisan?.location ?? ""} ${p.origin ?? ""} ${(p.materials ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") return a.baseAmountMinor - b.baseAmountMinor;
      if (sortBy === "price_desc") return b.baseAmountMinor - a.baseAmountMinor;
      if (sortBy === "moq_asc") return a.minOrderQuantity - b.minOrderQuantity;
      return 0;
    });

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-5 sm:py-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <p className="text-xs text-[#707070] sm:text-sm">Home / Explore the Craft</p>
        <span className="rounded-full bg-[#FFF1E8] px-3 py-1 text-[11px] font-semibold text-[#C94C0D] sm:text-xs">
          Indicative catalog estimates · Formal quotes confirmed per project
        </span>
      </div>

      <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-[-.04em] sm:text-4xl md:text-5xl">
            Explore the Craft
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm text-[#707070] sm:mt-3 sm:text-base">
            Showing {filtered.length} handcrafted pieces across {Math.max(artisansCount, 1)} Indian workshops. Click any piece to inspect dimensions, materials, customization options, and indicative B2B pricing.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center md:w-auto">
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products, materials..."
            aria-label="Filter catalog by keyword"
            className="min-w-0 w-full rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#F1641E] sm:w-56"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className="flex shrink-0 items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold hover:border-[#F1641E] lg:hidden"
            >
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#F1641E] px-1.5 text-[11px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
            <select
              value={sortBy}
              aria-label="Sort products"
              onChange={(e) =>
                setSortBy(e.target.value as "featured" | "price_asc" | "price_desc" | "moq_asc")
              }
              className="min-w-0 flex-1 rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold sm:flex-initial sm:px-5 sm:py-3"
            >
              <option value="featured">Featured first</option>
              <option value="price_asc">Estimate: low to high</option>
              <option value="price_desc">Estimate: high to low</option>
              <option value="moq_asc">Lowest MOQ first</option>
            </select>
          </div>
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="mt-4 rounded-2xl border border-black/10 bg-white p-4 shadow-sm lg:hidden">
          <div className="flex items-center justify-between border-b border-black/8 pb-3">
            <p className="font-heading text-base font-bold">Refine catalog</p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory("All products");
                onSearchChange("");
                setCustomOnly(false);
                setMaxMoq(null);
                setSelectedOrigin("All regions");
              }}
              className="text-xs font-bold text-[#F1641E]"
            >
              Clear all
            </button>
          </div>
          <div className="mt-3 space-y-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#333]">
              <input
                type="checkbox"
                checked={customOnly}
                onChange={(e) => setCustomOnly(e.target.checked)}
              />
              Customizable specifications only
            </label>
            <div>
              <p className="text-xs font-bold text-[#707070]">Minimum order</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[5, 10, 20].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMaxMoq(maxMoq === m ? null : m)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      maxMoq === m ? "bg-[#222] text-white" : "bg-[#F7F1E8]"
                    }`}
                  >
                    ≤ {m} pcs
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-[#707070]">Craft region</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {origins.map((region) => (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setSelectedOrigin(region)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      selectedOrigin === region
                        ? "bg-[#FFF1E8] font-bold text-[#C94C0D]"
                        : "bg-[#F7F1E8] text-[#5c5852]"
                    }`}
                  >
                    {region}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="my-7 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Craft categories">
        {CRAFT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => onSelectCategory(cat)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
              selectedCategory === cat
                ? "bg-[#222] text-white"
                : "border border-black/10 bg-white hover:border-[#F1641E]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex gap-10">
        <aside className="hidden w-60 shrink-0 lg:block">
          <p className="mb-5 font-heading text-lg font-bold">Refine catalog</p>

          <div className="border-b border-black/8 py-4">
            <button
              onClick={() => setOpenFilter(openFilter === "Customization" ? null : "Customization")}
              className="flex w-full items-center justify-between text-sm font-semibold"
            >
              <span>Customization</span>
              <span>{openFilter === "Customization" ? "−" : "+"}</span>
            </button>
            {openFilter === "Customization" && (
              <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5c5852]">
                <input
                  type="checkbox"
                  checked={customOnly}
                  onChange={(e) => setCustomOnly(e.target.checked)}
                />
                Customizable specifications only
              </label>
            )}
          </div>

          <div className="border-b border-black/8 py-4">
            <button
              onClick={() => setOpenFilter(openFilter === "MOQ" ? null : "MOQ")}
              className="flex w-full items-center justify-between text-sm font-semibold"
            >
              <span>Minimum order</span>
              <span>{openFilter === "MOQ" ? "−" : "+"}</span>
            </button>
            {openFilter === "MOQ" && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[5, 10, 20].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMaxMoq(maxMoq === m ? null : m)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      maxMoq === m ? "bg-[#222] text-white" : "bg-[#F7F1E8]"
                    }`}
                  >
                    ≤ {m} pcs
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-b border-black/8 py-4">
            <button
              onClick={() => setOpenFilter(openFilter === "Region" ? null : "Region")}
              className="flex w-full items-center justify-between text-sm font-semibold"
            >
              <span>Craft region</span>
              <span>{openFilter === "Region" ? "−" : "+"}</span>
            </button>
            {openFilter === "Region" && (
              <div className="mt-3 space-y-1.5">
                {origins.map((region) => (
                  <button
                    key={region}
                    onClick={() => setSelectedOrigin(region)}
                    className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium ${
                      selectedOrigin === region
                        ? "bg-[#FFF1E8] font-bold text-[#C94C0D]"
                        : "text-[#5c5852] hover:bg-[#F7F1E8]"
                    }`}
                  >
                    {region}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => {
              onSelectCategory("All products");
              onSearchChange("");
              setCustomOnly(false);
              setMaxMoq(null);
              setSelectedOrigin("All regions");
            }}
            className="mt-5 text-xs font-bold text-[#F1641E] hover:underline"
          >
            CLEAR ALL FILTERS
          </button>

          <div className="mt-8 rounded-2xl bg-[#DCEFE5] p-4">
            <p className="text-xs font-bold text-[#267153]">Need bespoke sizing?</p>
            <p className="mt-1 text-xs leading-relaxed text-[#3f594d]">
              Describe your project to our AI assistant to build a tailored sourcing brief.
            </p>
            <button
              onClick={onStartCustomSourcing}
              className="mt-3 text-xs font-bold text-[#222] underline"
            >
              Start Custom Sourcing →
            </button>
          </div>
        </aside>

        {filtered.length === 0 ? (
          <div className="flex-1 rounded-2xl border border-black/8 bg-white p-12 text-center">
            <p className="font-heading text-xl font-bold">No matching catalog pieces</p>
            <p className="mt-2 text-sm text-[#707070]">
              Try clearing filters or start a guided AI custom sourcing brief for bespoke production.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                secondary
                onClick={() => {
                  onSelectCategory("All products");
                  onSearchChange("");
                  setCustomOnly(false);
                  setMaxMoq(null);
                  setSelectedOrigin("All regions");
                }}
              >
                Reset filters
              </Button>
              <Button onClick={onStartCustomSourcing}>Start Custom Sourcing</Button>
            </div>
          </div>
        ) : (
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p, i) => (
              <ProductCard
                key={p._id}
                product={p}
                index={i}
                liked={likedIds.has(p._id)}
                onToggleLike={() => onToggleLike(p._id)}
                onSelect={() => onSelectProduct(p)}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export function ProductDetailScreen({
  product,
  allProducts,
  artisans,
  briefIds,
  onSelectProduct,
  onSelectArtisan,
  onRequestQuote,
  onCustomizeProduct,
  onToggleBriefItem,
  go,
}: {
  product: Product | null;
  allProducts: Product[];
  artisans: ArtisanProfile[];
  briefIds: Set<string>;
  onSelectProduct: (p: Product) => void;
  onSelectArtisan: (a: ArtisanProfile) => void;
  onRequestQuote: (ctx: SourcingStartContext) => void;
  onCustomizeProduct: (ctx: SourcingStartContext) => void;
  onToggleBriefItem: (p: Product) => void;
  go: (s: Screen) => void;
}) {
  const [selectedCustomOpt, setSelectedCustomOpt] = useState<string>("");

  useEffect(() => {
    setSelectedCustomOpt(product?.customizationOptions?.[0] ?? "");
  }, [product?._id]);

  if (!product) {
    return (
      <main className="mx-auto max-w-[1440px] px-5 py-16 lg:px-10">
        <h1 className="font-heading text-3xl font-bold">Select a product to inspect</h1>
        <p className="mt-2 text-sm text-[#707070]">
          Browse Explore the Craft to view detailed dimensions, materials, customization options, and B2B estimates.
        </p>
        <Button onClick={() => go("marketplace")} className="mt-5">
          Explore the Craft
        </Button>
      </main>
    );
  }

  const mainImage = product.images?.[0]?.url || "/assets/products/walnut-console.jpg";
  const matchedArtisan = artisans.find(
    (a) =>
      a._id === product.artisanProfileId ||
      a.businessName.toLowerCase() === (product.artisan?.businessName ?? "").toLowerCase(),
  );
  const workshopName =
    product.artisan?.businessName ?? matchedArtisan?.businessName ?? "Sample Craft Workshop";
  const workshopLocation =
    product.artisan?.location ?? matchedArtisan?.location ?? product.origin ?? "India";
  const leadDays = product.leadTimeDays ?? product.artisan?.leadTimeDays ?? matchedArtisan?.leadTimeDays ?? 30;
  const inBrief = briefIds.has(product._id);

  const priceLabel = product.maxAmountMinor
    ? `${formatMoney(product.baseAmountMinor, product.currency)} – ${formatMoney(product.maxAmountMinor, product.currency)}`
    : formatMoney(product.baseAmountMinor, product.currency);

  const relatedProducts = allProducts
    .filter((p) => p._id !== product._id && p.category === product.category)
    .concat(allProducts.filter((p) => p._id !== product._id && p.category !== product.category))
    .slice(0, 3);

  function buildContext(mode: "quote" | "customize"): SourcingStartContext {
    const optNote = selectedCustomOpt ? ` Preferred option: ${selectedCustomOpt}.` : "";
    const prefix =
      mode === "customize"
        ? `I would like to customize "${product!.name}" from ${workshopName} (${product!.category}).`
        : `I would like to request a B2B quote for "${product!.name}" (${product!.category}).`;
    return {
      initialPrompt: `${prefix} Needed quantity: ${product!.minOrderQuantity} pieces, materials: ${product!.materials.join(", ")}, dimensions: ${product!.dimensions ?? "standard"}.${optNote}`,
      productType: product!.category,
      title: `${mode === "customize" ? "Custom" : "Quote"}: ${product!.name}`,
      materials: product!.materials.join(", "),
      dimensions: product!.dimensions,
      quantity: product!.minOrderQuantity,
      targetUnitBudgetUsd: Math.round(product!.baseAmountMinor / 100),
      sourceLabel: product!.name,
    };
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-5 sm:py-10 lg:px-10">
      <p className="mb-5 flex flex-wrap items-center gap-1 text-xs text-[#707070] sm:mb-6 sm:text-sm">
        <button onClick={() => go("marketplace")} className="hover:underline">
          Explore the Craft
        </button>{" "}
        / <span>{product.category}</span> / <span className="font-medium text-[#222]">{product.name}</span>
      </p>

      <div className="grid gap-7 lg:grid-cols-[1.12fr_.88fr] lg:gap-10">
        <div className="min-w-0">
          <div className="aspect-[4/3] overflow-hidden rounded-[22px] bg-[#F7F1E8] sm:rounded-[26px]">
            <img
              src={mainImage}
              alt={product.images?.[0]?.altText || product.name}
              onError={(e) => {
                e.currentTarget.src = "/assets/products/walnut-console.jpg";
              }}
              className="h-full w-full object-cover"
            />
          </div>
          {product.storyExcerpt && (
            <div className="mt-5 rounded-2xl border border-black/7 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[#F1641E]">
                Craftsmanship note
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#4f4b47]">{product.storyExcerpt}</p>
              {product.techniques && (
                <p className="mt-2 text-xs text-[#707070]">
                  <strong>Technique:</strong> {product.techniques}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            {product.customizable && (
              <span className="rounded-full bg-[#DCEFE5] px-3 py-1 text-xs font-bold text-[#267153]">
                CUSTOMIZABLE B2B
              </span>
            )}
            <span className="rounded-full bg-[#FFF1E8] px-3 py-1 text-xs font-bold text-[#C94C0D]">
              {product.isSample ? "ILLUSTRATIVE SAMPLE ESTIMATE" : "CATALOG LISTING"}
            </span>
          </div>

          <h1 className="mt-4 font-heading text-3xl font-bold tracking-[-.04em] md:text-4xl">
            {product.name}
          </h1>

          <p className="mt-3 text-sm text-[#707070]">
            Workshop:{" "}
            <button
              onClick={() => {
                if (matchedArtisan) onSelectArtisan(matchedArtisan);
                go("artisan");
              }}
              className="font-bold text-[#222] underline hover:text-[#F1641E]"
            >
              {workshopName}
            </button>{" "}
            · {workshopLocation}
          </p>

          <div className="my-5 rounded-2xl border border-black/8 bg-[#FFF9F1] p-4 sm:my-6 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#707070]">
                  Indicative B2B estimate
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#222] sm:text-3xl">
                  {priceLabel}{" "}
                  <span className="text-sm font-normal text-[#707070]">/ piece</span>
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-[#707070]">Minimum Order (MOQ)</p>
                <p className="font-heading text-lg font-bold">{product.minOrderQuantity} pieces</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#5c5852]">
              Estimated pricing only — not a binding supplier quote. Final unit price, shipping, and duties are confirmed once an artisan reviews your brief.
            </p>
          </div>

          <p className="leading-relaxed text-[#4f4b47]">{product.description}</p>

          <div className="mt-6 grid grid-cols-1 gap-3 text-sm min-[420px]:grid-cols-2">
            {[
              ["Materials", product.materials.join(", ") || "Artisan choice"],
              ["Dimensions", product.dimensions || "Custom dimensions available"],
              ["Indicative lead time", `~${leadDays} days`],
              ["Origin region", workshopLocation],
            ].map(([label, val]) => (
              <div key={label} className="min-w-0 rounded-xl bg-[#F7F1E8] p-3.5 sm:p-4">
                <p className="text-xs text-[#707070]">{label}</p>
                <p className="mt-1 break-words font-semibold text-[#222]">{val}</p>
              </div>
            ))}
          </div>

          {product.customizationOptions && product.customizationOptions.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#707070]">
                Select customization focus (optional)
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.customizationOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedCustomOpt(opt)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      selectedCustomOpt === opt
                        ? "bg-[#222] text-white"
                        : "border border-black/10 bg-white hover:border-[#F1641E]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Button onClick={() => onRequestQuote(buildContext("quote"))} className="w-full">
              Request a Quote <Icon name="arrow" size={16} />
            </Button>
            <Button
              secondary
              onClick={() => onCustomizeProduct(buildContext("customize"))}
              className="w-full"
            >
              Customize with AI
            </Button>
          </div>
          <Button
            secondary
            onClick={() => onToggleBriefItem(product)}
            className={`mt-3 w-full ${inBrief ? "border-[#267153] bg-[#DCEFE5] text-[#267153]" : ""}`}
          >
            {inBrief ? "✓ Added to Sourcing Brief (click to remove)" : "+ Add to Sourcing Brief"}
          </Button>
          <p className="mt-3 text-center text-xs text-[#707070]">
            Starts with guided AI brief intake · No payment required until you accept a formal quote
          </p>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-black/8 pt-12">
          <SectionTitle
            eyebrow="Continue exploring"
            title="Related handcrafted pieces"
            action="Back to catalog"
            onAction={() => go("marketplace")}
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((p, idx) => (
              <ProductCard
                key={p._id}
                product={p}
                index={idx}
                onSelect={() => onSelectProduct(p)}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function StoriesScreen({
  products,
  artisans,
  onSelectProduct,
  onSelectArtisan,
  onRequestCustomVersion,
}: {
  products: Product[];
  artisans: ArtisanProfile[];
  onSelectProduct: (p: Product) => void;
  onSelectArtisan: (a: ArtisanProfile) => void;
  onRequestCustomVersion: (ctx: SourcingStartContext) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [activeStory, setActiveStory] = useState<StoryObject | null>(null);

  const categories = ["All", ...Array.from(new Set(SAMPLE_STORIES.map((s) => s.category)))];
  const visibleStories = SAMPLE_STORIES.filter(
    (s) => categoryFilter === "All" || s.category === categoryFilter,
  );

  function openLinkedProduct(story: StoryObject) {
    const match =
      products.find((p) => p._id === story.productId) ||
      products.find((p) => p.name.toLowerCase() === story.title.toLowerCase()) ||
      products[0];
    if (match) onSelectProduct(match);
  }

  function openLinkedArtisan(story: StoryObject) {
    const match =
      artisans.find((a) => a._id === story.artisanId) ||
      artisans.find((a) => a.businessName.toLowerCase() === story.artisanName.toLowerCase());
    if (match) onSelectArtisan(match);
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-5 sm:py-12 lg:px-10">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
          Objects with Story
        </p>
        <h1 className="mt-2.5 font-heading text-3xl font-bold tracking-[-.04em] sm:mt-3 sm:text-4xl md:text-5xl">
          Craft traditions behind the objects
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5c5852] sm:mt-4 sm:text-base md:text-lg">
          Explore the materials, regional techniques, and workshop making processes behind Artisan Atlas&apos;s featured pieces.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-[#F1641E]/20 bg-[#FFF7F2] px-5 py-3.5 text-xs leading-relaxed text-[#7c3712]">
        <strong>Illustrative Marketplace Showcase:</strong> The craft stories and workshop attributions below are demo marketplace content illustrating regional Indian craft methods. They do not represent third-party sustainability certifications or verified historical provenance; formal product specifications are confirmed per quote.
      </div>

      <div className="my-8 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              categoryFilter === cat
                ? "bg-[#222] text-white"
                : "border border-black/10 bg-white hover:border-[#F1641E]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {visibleStories.map((story) => (
          <article
            key={story.id}
            className="flex flex-col overflow-hidden rounded-[24px] border border-black/8 bg-white shadow-[0_10px_35px_rgba(40,30,20,.05)]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-[#F7F1E8]">
              <img
                src={story.imageUrl}
                alt={`${story.title} — ${story.originRegion}`}
                className="h-full w-full object-cover transition duration-500 hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#222]">
                {story.category}
              </span>
              <span className="absolute bottom-3 left-3 rounded-full bg-[#222]/80 px-3 py-1 text-[11px] font-semibold text-white">
                {story.originRegion}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-6">
              <h2 className="font-heading text-xl font-bold text-[#222]">{story.title}</h2>
              <p className="mt-1 text-xs font-semibold text-[#F1641E]">
                Workshop: {story.artisanName} (Sample)
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#4f4b47]">{story.shortStory}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {story.materialsAndTechniques.slice(0, 3).map((m) => (
                  <span
                    key={m}
                    className="rounded-full bg-[#F7F1E8] px-2.5 py-1 text-[11px] font-medium text-[#5c5852]"
                  >
                    {m}
                  </span>
                ))}
              </div>

              <div className="mt-auto pt-5">
                <div className="mb-4 flex items-center justify-between border-t border-black/7 pt-4 text-xs text-[#707070]">
                  <span>{story.indicativePriceRange}</span>
                  <span>~{story.leadTimeDays}d lead</span>
                </div>
                <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                  <Button
                    secondary
                    onClick={() => setActiveStory(story)}
                    className="px-3 py-2 text-xs"
                  >
                    Read craft story
                  </Button>
                  <Button
                    onClick={() =>
                      onRequestCustomVersion({
                        initialPrompt: `I'd like a custom version inspired by "${story.title}" from ${story.originRegion} using ${story.materialsAndTechniques.slice(0, 2).join(" and ")}.`,
                        productType: story.category,
                        title: `Custom version: ${story.title}`,
                        materials: story.materialsAndTechniques.join(", "),
                        dimensions: story.dimensions,
                        sourceLabel: story.title,
                      })
                    }
                    className="px-3 py-2 text-xs"
                  >
                    Request custom
                  </Button>
                </div>
                <button
                  onClick={() => openLinkedProduct(story)}
                  className="mt-3 w-full text-center text-xs font-bold text-[#707070] hover:text-[#F1641E]"
                >
                  View catalog specifications →
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Story Detail Reader Modal */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-3 backdrop-blur-sm sm:p-4"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-[22px] bg-[#FFFDF9] p-5 shadow-2xl sm:rounded-[28px] sm:p-6 md:p-9"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-modal-title"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
                  {activeStory.category} · {activeStory.originRegion}
                </p>
                <h2 id="story-modal-title" className="mt-1 font-heading text-2xl font-bold sm:text-3xl">
                  {activeStory.title}
                </h2>
              </div>
              <button
                onClick={() => setActiveStory(null)}
                aria-label="Close story"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F4F4F2]"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="mt-5 aspect-[16/9] overflow-hidden rounded-2xl bg-[#F7F1E8]">
              <img
                src={activeStory.imageUrl}
                alt={activeStory.title}
                className="h-full w-full object-cover"
              />
            </div>

            <p className="mt-6 text-base leading-relaxed text-[#333]">{activeStory.shortStory}</p>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-[#F7F1E8] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#707070]">
                  Materials & Techniques
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-[#333]">
                  {activeStory.materialsAndTechniques.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-[#DCEFE5] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#267153]">
                  Illustrative Workshop Attribution
                </p>
                <button
                  onClick={() => {
                    setActiveStory(null);
                    openLinkedArtisan(activeStory);
                  }}
                  className="mt-2 block text-left font-heading text-lg font-bold text-[#222] underline"
                >
                  {activeStory.artisanName}
                </button>
                <p className="mt-1 text-xs text-[#3f594d]">
                  Dimensions: {activeStory.dimensions} · {activeStory.indicativePriceRange}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-heading text-lg font-bold">How it is crafted</h3>
              <ol className="mt-3 space-y-3">
                {activeStory.makingProcess.map((step, i) => (
                  <li key={i} className="flex gap-3 rounded-xl border border-black/7 bg-white p-4 text-sm text-[#4f4b47]">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#FFF1E8] text-xs font-bold text-[#F1641E]">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button
                onClick={() => {
                  const s = activeStory;
                  setActiveStory(null);
                  onRequestCustomVersion({
                    initialPrompt: `I want to commission a custom version of "${s.title}" (${s.category}) crafted with ${s.materialsAndTechniques.slice(0, 2).join(", ")}.`,
                    productType: s.category,
                    title: `Custom version: ${s.title}`,
                    materials: s.materialsAndTechniques.join(", "),
                    dimensions: s.dimensions,
                    sourceLabel: s.title,
                  });
                }}
              >
                Request Custom Version <Icon name="arrow" size={16} />
              </Button>
              <Button
                secondary
                onClick={() => {
                  const s = activeStory;
                  setActiveStory(null);
                  openLinkedProduct(s);
                }}
              >
                View Product Specs
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function ArtisansScreen({
  artisans,
  selectedArtisan,
  products,
  profileMode,
  onSelectArtisan,
  onSelectProduct,
  onExploreWorkshopProducts,
  onSendSourcingRequest,
  go,
}: {
  artisans: ArtisanProfile[];
  selectedArtisan: ArtisanProfile | null;
  products: Product[];
  profileMode: boolean;
  onSelectArtisan: (a: ArtisanProfile) => void;
  onSelectProduct: (p: Product) => void;
  onExploreWorkshopProducts: (categoryOrSearch: string) => void;
  onSendSourcingRequest: (ctx: SourcingStartContext) => void;
  go: (s: Screen) => void;
}) {
  const [specialtyFilter, setSpecialtyFilter] = useState("All crafts");
  const [regionFilter, setRegionFilter] = useState("All regions");
  const [productTypeFilter, setProductTypeFilter] = useState("All product types");
  const [searchTerm, setSearchTerm] = useState("");
  const [detailData, setDetailData] = useState<{
    products: Product[];
    reviews: ReviewItem[];
  } | null>(null);

  const activeArtisan = selectedArtisan ?? artisans[0] ?? null;

  useEffect(() => {
    if (!profileMode || !activeArtisan || activeArtisan._id.startsWith("sample-")) {
      setDetailData(null);
      return;
    }
    let cancelled = false;
    api
      .getArtisan(activeArtisan._id)
      .then((res) => {
        if (!cancelled) {
          setDetailData({ products: res.products ?? [], reviews: res.reviews ?? [] });
        }
      })
      .catch(() => {
        if (!cancelled) setDetailData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [profileMode, activeArtisan]);

  if (profileMode && activeArtisan) {
    const workshopProducts =
      detailData?.products && detailData.products.length > 0
        ? detailData.products
        : products.filter(
            (p) =>
              p.artisanProfileId === activeArtisan._id ||
              (p.artisan?.businessName ?? "").toLowerCase() ===
                activeArtisan.businessName.toLowerCase(),
          );

    return (
      <main>
        <section className="bg-[#F7F1E8]">
          <div className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-5 sm:pt-8 lg:px-10">
            <button
              onClick={() => go("artisans")}
              className="text-sm font-bold text-[#5c5852] hover:text-[#F1641E]"
            >
              ← Back to Artisan Partners Directory
            </button>
          </div>
          <div className="mx-auto grid max-w-[1440px] gap-7 px-4 py-8 sm:px-5 sm:py-10 lg:grid-cols-[1fr_1.15fr] lg:gap-10 lg:px-10">
            <div className="self-center">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
                  Workshop profile
                </span>
                <StatusPill status={activeArtisan.verificationStatus} />
                {activeArtisan.isSample && (
                  <span className="rounded-full bg-[#222] px-3 py-1 text-[11px] font-bold text-white">
                    SAMPLE DIRECTORY PROFILE
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-heading text-3xl font-bold tracking-[-.04em] sm:mt-4 sm:text-4xl md:text-5xl">
                {activeArtisan.businessName}
              </h1>
              <p className="mt-2.5 text-sm font-medium text-[#5c5852] sm:mt-3 sm:text-base md:text-lg">
                {activeArtisan.location} · Indicative lead time ~{activeArtisan.leadTimeDays} days
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#4f4b47] sm:mt-5 sm:text-base">
                {activeArtisan.shortStory || activeArtisan.description}
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap">
                <Button
                  onClick={() =>
                    onSendSourcingRequest({
                      initialPrompt: `I want to send a sourcing request for ${activeArtisan.businessName} (${activeArtisan.craftSpecialties.slice(0, 2).join(", ")}) in ${activeArtisan.location}.`,
                      productType: activeArtisan.craftSpecialties[0] || "Furniture",
                      title: `Sourcing brief for ${activeArtisan.businessName}`,
                      materials: activeArtisan.materialsAndTechniques?.join(", "),
                      sourceLabel: activeArtisan.businessName,
                    })
                  }
                  className="w-full sm:w-auto"
                >
                  Send a Sourcing Request <Icon name="arrow" size={16} />
                </Button>
                <Button
                  secondary
                  onClick={() =>
                    onExploreWorkshopProducts(activeArtisan.craftSpecialties[0] || "All products")
                  }
                  className="w-full sm:w-auto"
                >
                  Explore Products
                </Button>
              </div>
            </div>
            <div className="overflow-hidden rounded-[20px] bg-white shadow-sm sm:rounded-[24px]">
              <img
                src={activeArtisan.imageUrl || "/assets/artisans/woodwork-workshop.png"}
                alt={activeArtisan.businessName}
                onError={(e) => {
                  e.currentTarget.src = "/assets/artisans/woodwork-workshop.png";
                }}
                className="h-60 w-full object-cover sm:h-80 lg:h-[400px]"
              />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-5 sm:py-14 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[.75fr_1.25fr]">
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-2xl font-bold">Craft & B2B capabilities</h2>
                <div className="mt-4 space-y-2.5 text-sm text-[#333]">
                  {(activeArtisan.b2bCapabilities ?? activeArtisan.craftSpecialties).map((x) => (
                    <p key={x} className="flex gap-2.5">
                      <span className="font-bold text-[#F1641E]">✓</span>
                      <span>{x}</span>
                    </p>
                  ))}
                </div>
              </div>

              {activeArtisan.materialsAndTechniques && (
                <div className="rounded-2xl border border-black/8 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#707070]">
                    Materials & Techniques
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeArtisan.materialsAndTechniques.map((m) => (
                      <span
                        key={m}
                        className="rounded-full bg-[#F7F1E8] px-3 py-1 text-xs font-medium text-[#4f4b47]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-[#DCEFE5] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#267153]">
                  Indicative lead time & capacity
                </p>
                <p className="mt-2 font-heading text-2xl font-bold text-[#222]">
                  ~{activeArtisan.leadTimeDays} days
                </p>
                {activeArtisan.monthlyCapacity && (
                  <p className="mt-1 text-xs text-[#3f594d]">{activeArtisan.monthlyCapacity}</p>
                )}
              </div>

              {detailData?.reviews && detailData.reviews.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-heading text-lg font-bold">Buyer reviews</h3>
                  {detailData.reviews.map((r) => (
                    <div key={r._id} className="rounded-2xl border border-black/8 bg-white p-4">
                      <div className="flex items-center justify-between">
                        <strong className="text-sm">{r.title}</strong>
                        <span className="text-xs font-bold text-[#F1641E]">{r.rating} / 5 ★</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#5c5852]">{r.comment}</p>
                      <p className="mt-2 text-[11px] text-[#707070]">{formatDate(r.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <SectionTitle title="Product examples from this workshop" />
              {workshopProducts.length === 0 ? (
                <div className="rounded-2xl bg-[#F7F1E8] p-7">
                  <p className="text-sm text-[#4f4b47]">
                    This workshop produces custom runs based on buyer specifications.
                  </p>
                  <Button
                    onClick={() =>
                      onSendSourcingRequest({
                        initialPrompt: `Looking for bespoke production with ${activeArtisan.businessName} (${activeArtisan.craftSpecialties.join(", ")}).`,
                        productType: activeArtisan.craftSpecialties[0] || "Furniture",
                        sourceLabel: activeArtisan.businessName,
                      })
                    }
                    className="mt-4"
                  >
                    Start Custom Sourcing Brief
                  </Button>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2">
                  {workshopProducts.map((p, idx) => (
                    <ProductCard
                      key={p._id}
                      product={p}
                      index={idx}
                      onSelect={() => onSelectProduct(p)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    );
  }

  const craftFilters = [
    "All crafts",
    "Furniture",
    "Rugs & Carpets",
    "Textiles",
    "Lighting",
    "Ceramics",
    "Wooden Crafts",
    "Home Décor",
  ];

  const regionOptions = [
    "All regions",
    ...Array.from(
      new Set(
        artisans
          .map((a) => a.location.split(",")[0]?.trim())
          .filter((x): x is string => Boolean(x)),
      ),
    ),
  ];

  const productTypeOptions = [
    "All product types",
    "Consoles & Dining Tables",
    "Lounge Seating & Trays",
    "Cushions & Block Prints",
    "Wool Rugs & Dhurries",
    "Brass & Rattan Lamps",
    "Stoneware & Vessels",
    "Wall Reliefs & Décor",
  ];

  const visibleArtisans = artisans.filter((a) => {
    const hay = `${a.businessName} ${a.location} ${a.craftSpecialties.join(" ")} ${a.description} ${(a.materialsAndTechniques ?? []).join(" ")} ${(a.productExamples ?? []).join(" ")}`.toLowerCase();

    if (specialtyFilter !== "All crafts") {
      const token = specialtyFilter.toLowerCase().replace("&", "").split(" ")[0] ?? "";
      if (!hay.includes(specialtyFilter.toLowerCase()) && (token ? !hay.includes(token) : false)) {
        return false;
      }
    }
    if (regionFilter !== "All regions" && !a.location.toLowerCase().includes(regionFilter.toLowerCase())) {
      return false;
    }
    if (productTypeFilter !== "All product types") {
      const keywords = productTypeFilter.toLowerCase().split(/[\s&]+/).filter((w) => w.length > 3);
      if (!keywords.some((kw) => hay.includes(kw))) return false;
    }
    if (searchTerm.trim() && !hay.includes(searchTerm.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-5 sm:py-12 lg:px-10">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
          Meet Our Artisan Partners
        </p>
        <h1 className="mt-2.5 font-heading text-3xl font-bold tracking-[-.04em] sm:mt-3 sm:text-4xl md:text-5xl">
          Regional Indian craft workshops
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5c5852] sm:mt-4 sm:text-base md:text-lg">
          Explore regional specializations across woodcarving, handloom textiles, brass lighting, ceramics, and hand-knotted carpets.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-[#F1641E]/20 bg-[#FFF7F2] px-4 py-3.5 text-xs leading-relaxed text-[#7c3712] sm:px-5">
        <strong>Sample Directory Notice:</strong> Sample workshop profiles below demonstrate regional craft capabilities, customization scopes, and indicative lead times. They are illustrative marketplace entries rather than verified real-world supplier audits.
      </div>

      {/* Search and filters */}
      <div className="mt-7 grid gap-3 rounded-2xl border border-black/8 bg-white p-4 md:grid-cols-[1.4fr_1fr_1fr_auto]">
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search workshop, craft, material, or product..."
          aria-label="Search artisan directory"
          className="min-w-0 w-full rounded-xl border border-black/10 px-4 py-2.5 text-sm outline-none focus:border-[#F1641E]"
        />
        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          aria-label="Filter by region"
          className="min-w-0 w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-medium"
        >
          {regionOptions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={productTypeFilter}
          onChange={(e) => setProductTypeFilter(e.target.value)}
          aria-label="Filter by product type"
          className="rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-medium"
        >
          {productTypeOptions.map((pt) => (
            <option key={pt} value={pt}>
              {pt}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            setSpecialtyFilter("All crafts");
            setRegionFilter("All regions");
            setProductTypeFilter("All product types");
            setSearchTerm("");
          }}
          className="rounded-xl bg-[#F7F1E8] px-4 py-2.5 text-xs font-bold text-[#222] hover:bg-[#F3D5C0]"
        >
          Reset
        </button>
      </div>

      <div className="my-6 flex flex-wrap gap-2">
        {craftFilters.map((spec) => (
          <button
            key={spec}
            onClick={() => setSpecialtyFilter(spec)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              specialtyFilter === spec
                ? "bg-[#222] text-white"
                : "border border-black/10 bg-white hover:border-[#F1641E]"
            }`}
          >
            {spec}
          </button>
        ))}
      </div>

      {visibleArtisans.length === 0 ? (
        <div className="rounded-2xl border border-black/8 bg-white p-12 text-center">
          <p className="font-heading text-xl font-bold">No artisan workshops match those filters</p>
          <p className="mt-2 text-sm text-[#707070]">
            Reset your filters or start a guided AI sourcing request and we&apos;ll recommend a matching craft cluster.
          </p>
          <Button
            secondary
            onClick={() => {
              setSpecialtyFilter("All crafts");
              setRegionFilter("All regions");
              setProductTypeFilter("All product types");
              setSearchTerm("");
            }}
            className="mt-5"
          >
            Show all workshops
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleArtisans.map((a) => (
            <article
              key={a._id}
              className="flex flex-col overflow-hidden rounded-[22px] border border-black/8 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(40,30,20,.07)]"
            >
              <button
                onClick={() => {
                  onSelectArtisan(a);
                  go("artisan");
                }}
                className="relative h-60 w-full overflow-hidden bg-[#F7F1E8] text-left"
              >
                <img
                  src={a.imageUrl || "/assets/artisans/woodwork-workshop.png"}
                  alt={`${a.businessName} craft workshop`}
                  onError={(e) => {
                    e.currentTarget.src = "/assets/artisans/woodwork-workshop.png";
                  }}
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#267153]">
                  {a.isSample ? "Sample Partner" : `${a.verificationStatus} Partner`}
                </span>
              </button>

              <div className="flex flex-1 flex-col p-5">
                <button
                  onClick={() => {
                    onSelectArtisan(a);
                    go("artisan");
                  }}
                  className="text-left"
                >
                  <h2 className="font-heading text-xl font-bold text-[#222] hover:text-[#F1641E]">
                    {a.businessName}
                  </h2>
                </button>
                <p className="mt-1 text-xs font-semibold text-[#F1641E]">
                  {a.craftSpecialties.join(" · ") || "Handcrafted Goods"}
                </p>
                <p className="mt-1 text-xs text-[#707070]">
                  {a.location} · Indicative lead time ~{a.leadTimeDays}d
                </p>

                <p className="mt-3 text-sm leading-relaxed text-[#4f4b47]">{a.description}</p>

                {a.productExamples && a.productExamples.length > 0 && (
                  <p className="mt-3 text-xs text-[#5c5852]">
                    <strong>Examples:</strong> {a.productExamples.slice(0, 2).join(", ")}
                  </p>
                )}

                {a.monthlyCapacity && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#707070]">
                    Capacity: {a.monthlyCapacity}
                  </p>
                )}

                <div className="mt-auto grid grid-cols-1 gap-2 pt-5 min-[380px]:grid-cols-2">
                  <Button
                    secondary
                    onClick={() => {
                      onSelectArtisan(a);
                      go("artisan");
                    }}
                    className="px-3 py-2 text-xs"
                  >
                    Explore Products
                  </Button>
                  <Button
                    onClick={() =>
                      onSendSourcingRequest({
                        initialPrompt: `I would like to source custom pieces with ${a.businessName} (${a.craftSpecialties.slice(0, 2).join(", ")}) in ${a.location}.`,
                        productType: a.craftSpecialties[0] || "Furniture",
                        title: `Sourcing request: ${a.businessName}`,
                        materials: a.materialsAndTechniques?.join(", "),
                        sourceLabel: a.businessName,
                      })
                    }
                    className="px-3 py-2 text-xs"
                  >
                    Sourcing Request
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export function SourcingGuideScreen({ go }: { go: (s: Screen) => void }) {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-5 sm:py-12 lg:px-10">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
          Buyer Resources & Trade Workflow
        </p>
        <h1 className="mt-2.5 font-heading text-3xl font-bold tracking-[-.04em] sm:mt-3 sm:text-4xl md:text-5xl">
          How B2B Custom Sourcing Works
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5c5852] sm:mt-4 sm:text-base md:text-lg">
          Artisan Atlas pairs AI-assisted specification intake with formal human quoting, Stripe-secured milestone payments, and export logistics tracking.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {SOURCING_GUIDE_STEPS.map((s) => (
          <div key={s.step} className="rounded-[24px] border border-black/8 bg-white p-6">
            <span className="inline-block rounded-full bg-[#FFF1E8] px-3 py-1 text-xs font-extrabold text-[#F1641E]">
              Step {s.step}
            </span>
            <h2 className="mt-4 font-heading text-xl font-bold">{s.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5c5852]">{s.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl bg-[#F7F1E8] p-6">
          <h3 className="font-heading text-lg font-bold">Estimates vs. Formal Quotes</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#4f4b47]">
            Catalog prices and AI-suggested ranges are indicative planning estimates. Binding commercial totals, shipping, and duties are issued only after workshop review.
          </p>
        </div>
        <div className="rounded-2xl bg-[#DCEFE5] p-6">
          <h3 className="font-heading text-lg font-bold">Deposit & Invoice Protection</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#3f594d]">
            Manufacturing deposits and milestone settlements run through Stripe Hosted Checkout and Stripe Invoices—never storing raw card numbers on platform servers.
          </p>
        </div>
        <div className="rounded-2xl bg-white p-6 border border-black/8">
          <h3 className="font-heading text-lg font-bold">Samples & QC Allowances</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#4f4b47]">
            Studio and Trade buyer memberships include pre-production sample requests, design revisions, and quality inspections before international dispatch.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Button onClick={() => go("sourcing")}>
          Start AI Custom Sourcing <Icon name="arrow" size={16} />
        </Button>
        <Button secondary onClick={() => go("marketplace")}>
          Explore the Craft
        </Button>
        <Button secondary onClick={() => go("buyer")}>
          Open Buyer Portal
        </Button>
      </div>
    </main>
  );
}
