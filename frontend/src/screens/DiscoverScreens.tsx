import { useEffect, useState } from "react";
import { api } from "../api/client.ts";
import {
  Button,
  formatDate,
  formatMoney,
  getProductVisual,
  Icon,
  ProductCard,
  SectionTitle,
  StatusPill,
} from "../components/ui.tsx";
import type { ArtisanProfile, Product, ReviewItem, Screen } from "../types.ts";

const HOME_CATEGORIES = [
  "Furniture",
  "Rugs & Carpets",
  "Home Décor",
  "Lighting",
  "Textiles",
  "Wooden Crafts",
  "Ceramics",
  "Custom Manufacturing",
];

const MARKETPLACE_PILLS = [
  "All products",
  "Furniture",
  "Textiles",
  "Lighting",
  "Ceramics",
  "Rugs & Carpets",
];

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
      <section className="mx-auto max-w-[1440px] px-4 pt-4 lg:px-8">
        <div className="relative min-h-[650px] overflow-hidden rounded-[28px] bg-[#F7F1E8]">
          <img
            src="/assets/artisan-hero.png"
            alt="Indian artisan carving a wooden piece in a sunlit workshop"
            className="absolute inset-0 h-full w-full object-cover object-[63%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFF9EF] via-[#FFF9EF]/80 to-transparent" />
          <div className="relative z-10 flex min-h-[650px] max-w-[700px] flex-col justify-center px-7 py-20 md:px-16">
            <span className="mb-6 w-fit rounded-full border border-[#F1641E]/25 bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[.18em] text-[#C94C0D] backdrop-blur">
              Crafted in India · Sourced globally
            </span>
            <h1 className="font-heading text-5xl font-extrabold leading-[.98] tracking-[-.055em] md:text-7xl">
              Discover Exceptional Indian Craftsmanship
            </h1>
            <p className="mt-6 max-w-[580px] text-lg leading-relaxed text-[#4f4b47]">
              Source handcrafted furniture, décor, textiles, and custom-made products directly from Indian artisans.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => go("marketplace")}>
                Explore Products <Icon name="arrow" size={17} />
              </Button>
              <Button secondary onClick={() => go("sourcing")}>
                Start Custom Sourcing
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 text-xs font-semibold text-[#5c5852]">
              <span>✓ Verified workshops</span>
              <span>✓ Quality assurance</span>
              <span>✓ Global logistics</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-20 lg:px-10">
        <SectionTitle
          eyebrow="Explore by craft"
          title="Made by hands. Built to last."
          action="View all categories"
          onAction={() => go("marketplace")}
        />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {HOME_CATEGORIES.map((c, i) => (
            <button
              key={c}
              onClick={() => {
                onSelectCategory(c === "Custom Manufacturing" ? "All products" : c);
                go(c === "Custom Manufacturing" ? "sourcing" : "marketplace");
              }}
              className={`group flex min-h-28 items-end justify-between rounded-[20px] p-5 text-left transition hover:-translate-y-1 ${
                ["bg-[#DCEFE5]", "bg-[#F3D5C0]", "bg-[#F7F1E8]"][i % 3]
              }`}
            >
              <span className="font-heading text-lg font-bold">{c}</span>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/70 transition group-hover:bg-[#F1641E] group-hover:text-white">
                <Icon name="arrow" size={15} />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-[1440px] px-5 lg:px-10">
          <SectionTitle
            eyebrow="Curated this week"
            title="Objects with a story"
            action="Explore marketplace"
            onAction={() => go("marketplace")}
          />
          {products.length === 0 ? (
            <div className="rounded-2xl bg-[#F7F1E8] p-8 text-center text-sm text-[#707070]">
              Loading curated catalog from Artisan Atlas workshops...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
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
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-20 lg:px-10">
        <SectionTitle
          eyebrow="The people behind the pieces"
          title="Meet our artisan partners"
          action="Explore all artisans"
          onAction={() => go("artisans")}
        />
        <div className="grid gap-5 md:grid-cols-3">
          {artisans.slice(0, 3).map((a, idx) => {
            const positions = ["12% 12%", "70% 52%", "23% 72%"];
            return (
              <button
                key={a._id}
                onClick={() => onSelectArtisan(a)}
                className="group overflow-hidden rounded-[22px] border border-black/8 bg-white text-left shadow-[0_10px_35px_rgba(40,30,20,.05)]"
              >
                <div className="h-64 overflow-hidden">
                  <img
                    src="/assets/craft-collection.png"
                    alt={a.businessName}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    style={{ objectPosition: positions[idx % positions.length] }}
                  />
                </div>
                <div className="p-5">
                  <div className="flex justify-between">
                    <h3 className="font-heading text-xl font-bold">{a.businessName}</h3>
                    <Icon name="arrow" />
                  </div>
                  <p className="mt-1 text-sm text-[#707070]">
                    {a.craftSpecialties.slice(0, 2).join(" · ") || "Heritage Craft"} · {a.location}
                  </p>
                  <p className="mt-4 text-xs font-bold uppercase tracking-wider">
                    Lead time ~{a.leadTimeDays} days
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-[1360px] px-5 pb-20">
        <div className="grid overflow-hidden rounded-[28px] bg-[#DCEFE5] md:grid-cols-[1.1fr_.9fr]">
          <div className="p-8 md:p-14">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#267153]">
              From idea to production
            </p>
            <h2 className="mt-4 font-heading text-4xl font-bold tracking-[-.04em] md:text-5xl">
              Can&apos;t find it? We&apos;ll source it.
            </h2>
            <p className="mt-5 max-w-xl text-[#4c6258]">
              Share a sketch, reference, or idea. Our sourcing team matches you with the right workshop and manages samples, quality, and delivery.
            </p>
            <Button onClick={() => go("sourcing")} className="mt-7">
              Start a sourcing brief <Icon name="arrow" size={17} />
            </Button>
          </div>
          <div className="min-h-72 bg-[url('/assets/craft-collection.png')] bg-cover bg-center" />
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
}) {
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");
  const [customOnly, setCustomOnly] = useState(false);
  const [maxMoq, setMaxMoq] = useState<number | null>(null);
  const [openFilter, setOpenFilter] = useState<string | null>("Customization");

  const filtered = products
    .filter((p) => {
      if (selectedCategory !== "All products" && !p.category.toLowerCase().includes(selectedCategory.toLowerCase())) {
        return false;
      }
      if (customOnly && !p.customizable) return false;
      if (maxMoq !== null && p.minOrderQuantity > maxMoq) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.name} ${p.category} ${p.description} ${p.artisan?.businessName ?? ""} ${p.artisan?.location ?? ""} ${(p.materials ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") return a.baseAmountMinor - b.baseAmountMinor;
      if (sortBy === "price_desc") return b.baseAmountMinor - a.baseAmountMinor;
      return 0;
    });

  return (
    <main className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10">
      <p className="text-sm text-[#707070]">Home / Marketplace</p>
      <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-heading text-4xl font-bold tracking-[-.04em] md:text-5xl">
            Handcrafted for remarkable spaces
          </h1>
          <p className="mt-3 text-[#707070]">
            {filtered.length} curated pieces from {Math.max(artisansCount, 1)} verified Indian workshops
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter by keyword..."
            className="rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#F1641E] md:hidden"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "featured" | "price_asc" | "price_desc")}
            className="rounded-full border border-black/10 bg-white px-5 py-3 text-sm font-semibold"
          >
            <option value="featured">Featured first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
      </div>

      <div className="my-8 flex gap-2 overflow-x-auto pb-2">
        {MARKETPLACE_PILLS.map((cat) => (
          <button
            key={cat}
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
          <p className="mb-6 font-heading text-lg font-bold">Filters</p>

          <div className="border-b border-black/8 py-4">
            <button
              onClick={() => setOpenFilter(openFilter === "Customization" ? null : "Customization")}
              className="flex w-full items-center justify-between text-sm font-semibold"
            >
              <span>Customization</span>
              <span>{openFilter === "Customization" ? "−" : "+"}</span>
            </button>
            {openFilter === "Customization" && (
              <label className="mt-3 flex items-center gap-2 text-xs font-medium text-[#5c5852]">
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

          <button
            onClick={() => {
              onSelectCategory("All products");
              onSearchChange("");
              setCustomOnly(false);
              setMaxMoq(null);
            }}
            className="mt-5 text-xs font-bold text-[#F1641E]"
          >
            CLEAR ALL
          </button>
        </aside>

        {filtered.length === 0 ? (
          <div className="flex-1 rounded-2xl border border-black/8 bg-white p-12 text-center">
            <p className="font-heading text-xl font-bold">No matching catalog pieces</p>
            <p className="mt-2 text-sm text-[#707070]">
              Try clearing filters or submit a custom sourcing brief for bespoke production.
            </p>
          </div>
        ) : (
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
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
  artisans,
  onSelectArtisan,
  onStartQuoteForProduct,
  go,
}: {
  product: Product | null;
  artisans: ArtisanProfile[];
  onSelectArtisan: (a: ArtisanProfile) => void;
  onStartQuoteForProduct: (p: Product) => void;
  go: (s: Screen) => void;
}) {
  if (!product) {
    return (
      <main className="mx-auto max-w-[1440px] px-5 py-16 lg:px-10">
        <p className="text-sm text-[#707070]">Select a product from the marketplace to view specs.</p>
        <Button onClick={() => go("marketplace")} className="mt-4">
          Browse marketplace
        </Button>
      </main>
    );
  }

  const visual = getProductVisual(product, 0);
  const matchedArtisan = artisans.find((a) => a._id === product.artisanProfileId);

  return (
    <main className="mx-auto max-w-[1440px] px-5 py-10 lg:px-10">
      <p className="mb-6 text-sm text-[#707070]">
        <button onClick={() => go("marketplace")} className="hover:underline">
          Marketplace
        </button>{" "}
        / {product.category} / {product.name}
      </p>
      <div className="grid gap-10 lg:grid-cols-[1.15fr_.85fr]">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 aspect-[16/10] overflow-hidden rounded-[24px] bg-[#F7F1E8]">
            <img
              src={visual.src}
              alt={product.name}
              className="h-full w-full object-cover"
              style={{ objectPosition: visual.objectPosition }}
            />
          </div>
          {["25% 62%", "78% 28%"].map((pos) => (
            <div key={pos} className="aspect-[4/3] overflow-hidden rounded-[18px] bg-[#F7F1E8]">
              <img
                src={visual.src}
                alt={`${product.name} detail`}
                className="h-full w-full object-cover"
                style={{ objectPosition: pos }}
              />
            </div>
          ))}
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          {product.customizable && (
            <span className="rounded-full bg-[#DCEFE5] px-3 py-1.5 text-xs font-bold text-[#267153]">
              CUSTOMIZABLE
            </span>
          )}
          <h1 className="mt-5 font-heading text-4xl font-bold tracking-[-.04em]">
            {product.name}
          </h1>
          <p className="mt-3 text-sm text-[#707070]">
            by{" "}
            <button
              onClick={() => {
                if (matchedArtisan) onSelectArtisan(matchedArtisan);
                go("artisan");
              }}
              className="font-bold text-[#222] underline"
            >
              {product.artisan?.businessName ?? matchedArtisan?.businessName ?? "Verified Workshop"}
            </button>{" "}
            · {product.artisan?.location ?? matchedArtisan?.location ?? "India"}
          </p>

          <div className="my-7 flex items-end justify-between border-y border-black/8 py-6">
            <div>
              <p className="text-sm text-[#707070]">Starting at</p>
              <p className="font-heading text-3xl font-bold">
                {formatMoney(product.baseAmountMinor, product.currency)}{" "}
                <span className="text-sm font-normal text-[#707070]">/ piece</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-[#707070]">Minimum order</p>
              <p className="font-bold">{product.minOrderQuantity} pieces</p>
            </div>
          </div>

          <p className="leading-relaxed text-[#56514c]">{product.description}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {[
              ["Materials", product.materials.join(", ") || "Artisan choice"],
              ["Lead time", `~${product.artisan?.leadTimeDays ?? matchedArtisan?.leadTimeDays ?? 30} days`],
              ["Category", product.category],
              ["Origin", product.artisan?.location ?? matchedArtisan?.location ?? "India"],
            ].map(([label, val]) => (
              <div key={label} className="rounded-xl bg-[#F7F1E8] p-4">
                <p className="text-xs text-[#707070]">{label}</p>
                <p className="mt-1 font-semibold">{val}</p>
              </div>
            ))}
          </div>

          <Button onClick={() => onStartQuoteForProduct(product)} className="mt-7 w-full">
            Request a custom quote
          </Button>
          <p className="mt-3 text-center text-xs text-[#707070]">
            No payment required · Formal quote approved by Artisan Atlas
          </p>
        </div>
      </div>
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
  go,
}: {
  artisans: ArtisanProfile[];
  selectedArtisan: ArtisanProfile | null;
  products: Product[];
  profileMode: boolean;
  onSelectArtisan: (a: ArtisanProfile) => void;
  onSelectProduct: (p: Product) => void;
  go: (s: Screen) => void;
}) {
  const [specialtyFilter, setSpecialtyFilter] = useState("All specializations");
  const [detailData, setDetailData] = useState<{
    products: Product[];
    reviews: ReviewItem[];
  } | null>(null);

  const activeArtisan = selectedArtisan ?? artisans[0] ?? null;

  useEffect(() => {
    if (!profileMode || !activeArtisan) return;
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
        : products.filter((p) => p.artisanProfileId === activeArtisan._id);

    return (
      <main>
        <section className="bg-[#F7F1E8]">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 lg:grid-cols-[1fr_1.25fr] lg:px-10">
            <div className="self-center">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
                  Workshop profile
                </span>
                <StatusPill status={activeArtisan.verificationStatus} />
              </div>
              <h1 className="mt-4 font-heading text-5xl font-bold tracking-[-.05em]">
                {activeArtisan.businessName}
              </h1>
              <p className="mt-3 text-lg text-[#707070]">
                {activeArtisan.location} · Lead time ~{activeArtisan.leadTimeDays} days
              </p>
              <p className="mt-6 max-w-xl leading-relaxed">{activeArtisan.description}</p>
              <Button onClick={() => go("sourcing")} className="mt-7">
                Source with this workshop
              </Button>
            </div>
            <img
              src="/assets/artisan-hero.png"
              alt={activeArtisan.businessName}
              className="h-[420px] w-full rounded-[24px] object-cover"
            />
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-5 py-16 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[.65fr_1.35fr]">
            <div>
              <h2 className="font-heading text-2xl font-bold">Workshop capabilities</h2>
              <div className="mt-5 space-y-3 text-sm">
                {(activeArtisan.craftSpecialties.length > 0
                  ? activeArtisan.craftSpecialties
                  : ["Bespoke manufacturing", "Export-grade finishing"]
                ).map((x) => (
                  <p key={x} className="flex gap-3">
                    <span className="text-[#F1641E]">✓</span>
                    {x}
                  </p>
                ))}
                <p className="flex gap-3">
                  <span className="text-[#F1641E]">✓</span>Hospitality-scale production & QC evidence
                </p>
              </div>
              <div className="mt-8 rounded-2xl bg-[#DCEFE5] p-5">
                <p className="text-xs font-bold uppercase tracking-wider">Typical lead time</p>
                <p className="mt-2 font-heading text-2xl font-bold">
                  {activeArtisan.leadTimeDays} days
                </p>
              </div>

              {detailData?.reviews && detailData.reviews.length > 0 && (
                <div className="mt-8 space-y-3">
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
              <SectionTitle title="Selected portfolio" />
              {workshopProducts.length === 0 ? (
                <p className="rounded-2xl bg-[#F7F1E8] p-6 text-sm text-[#707070]">
                  This workshop accepts custom manufacturing briefs directly.
                </p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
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

  const specializations = [
    "All specializations",
    "Furniture",
    "Textiles",
    "Ceramics",
    "Lighting",
    "Carpets",
  ];
  const visibleArtisans = artisans.filter((a) => {
    if (specialtyFilter === "All specializations") return true;
    const hay = `${a.craftSpecialties.join(" ")} ${a.description}`.toLowerCase();
    return hay.includes(specialtyFilter.toLowerCase().replace("s", "")) || hay.includes(specialtyFilter.toLowerCase());
  });

  const positions = ["12% 12%", "70% 52%", "23% 72%", "79% 28%"];

  return (
    <main className="mx-auto max-w-[1440px] px-5 py-14 lg:px-10">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
          Our maker network
        </p>
        <h1 className="mt-3 font-heading text-5xl font-bold tracking-[-.05em]">
          Meet India&apos;s finest workshops
        </h1>
        <p className="mt-4 text-lg text-[#707070]">
          Verified for craft quality, reliable production, and responsible practices.
        </p>
      </div>

      <div className="my-8 flex flex-wrap gap-2">
        {specializations.map((spec) => (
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleArtisans.map((a, i) => (
          <button
            key={a._id}
            onClick={() => {
              onSelectArtisan(a);
              go("artisan");
            }}
            className="overflow-hidden rounded-[22px] border border-black/8 bg-white text-left transition hover:-translate-y-0.5"
          >
            <img
              src="/assets/craft-collection.png"
              alt={a.businessName}
              className="h-64 w-full object-cover"
              style={{ objectPosition: positions[i % positions.length] }}
            />
            <div className="p-5">
              <div className="mb-2 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#56a67f]" />
                <span className="text-xs font-bold text-[#267153]">
                  {a.verificationStatus} PARTNER
                </span>
              </div>
              <h2 className="font-heading text-xl font-bold">{a.businessName}</h2>
              <p className="mt-1 text-sm text-[#707070]">
                {a.craftSpecialties.join(", ") || "Handcrafted goods"}
              </p>
              <p className="mt-4 text-sm font-semibold">
                {a.location} · ~{a.leadTimeDays}d lead time
              </p>
            </div>
          </button>
        ))}
      </div>
    </main>
  );
}
