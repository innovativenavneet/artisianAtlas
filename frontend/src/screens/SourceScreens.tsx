import { useState } from "react";
import { api, ApiError } from "../api/client.ts";
import { Button, Icon, ProductCard } from "../components/ui.tsx";
import type {
  ArtisanProfile,
  AuthUser,
  Product,
  SourcingRequest,
  SourcingRequestFile,
} from "../types.ts";

export function SourcingScreen({
  user,
  prefill,
  onOpenAuth,
  onCreated,
}: {
  user: AuthUser | null;
  prefill?: { title?: string; productType?: string; description?: string } | null;
  onOpenAuth: () => void;
  onCreated: (req: SourcingRequest) => void;
}) {
  const [step, setStep] = useState(1);
  const [productType, setProductType] = useState(prefill?.productType || "Furniture");
  const [title, setTitle] = useState(
    prefill?.title || "Boutique hotel bedside tables",
  );
  const [description, setDescription] = useState(
    prefill?.description ||
      "Looking for 40 solid wood side tables with carved detailing. Natural walnut finish, rounded edges.",
  );
  const [dimensions, setDimensions] = useState("55 × 45 × 60 cm");
  const [materialPreferences, setMaterialPreferences] = useState("FSC Indian Walnut");
  const [quantity, setQuantity] = useState(40);
  const [targetUnitUsd, setTargetUnitUsd] = useState(250);
  const [destinationCountry, setDestinationCountry] = useState("GB");
  const [currency, setCurrency] = useState("USD");
  const [files, setFiles] = useState<SourcingRequestFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = [
    "Furniture",
    "Home Décor",
    "Textiles",
    "Lighting",
    "Ceramics",
    "Tableware",
    "Rugs & Carpets",
    "Other",
  ];

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      onOpenAuth();
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const uploaded = await api.uploadFile(file, "sourcing-briefs");
      setFiles((prev) => [...prev, uploaded]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "File upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmitBrief() {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (user.role !== "BUYER") {
      setError("Only Buyer accounts can submit sourcing briefs. Switch to the Buyer demo account in Sign In.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createSourcingRequest({
        title,
        description,
        productType,
        quantity: Number(quantity) || 1,
        dimensions,
        materialPreferences,
        targetBudgetMinor: Math.max(0, Math.round((Number(targetUnitUsd) || 0) * (Number(quantity) || 1) * 100)),
        currency,
        destinationCountry: destinationCountry.toUpperCase().slice(0, 2) || "US",
        files,
      });
      onCreated(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit sourcing brief");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#F7F1E8] px-5 py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
              Custom sourcing brief
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold">
              Tell us what you&apos;re looking for
            </h1>
          </div>
          <span className="text-sm font-semibold">Step {step} of 4</span>
        </div>

        <div className="mb-8 grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((x) => (
            <div
              key={x}
              className={`h-1.5 rounded-full ${x <= step ? "bg-[#F1641E]" : "bg-black/10"}`}
            />
          ))}
        </div>

        <div className="rounded-[24px] bg-white p-6 shadow-[0_15px_50px_rgba(40,30,20,.07)] md:p-10">
          {step === 1 && (
            <>
              <h2 className="font-heading text-2xl font-bold">What would you like us to make?</h2>
              <p className="mt-2 text-sm text-[#707070]">
                Choose the closest category. You can add details next.
              </p>
              <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
                {categories.map((cat) => {
                  const active = productType === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setProductType(cat)}
                      className={`rounded-2xl border p-5 text-left font-semibold ${
                        active
                          ? "border-[#F1641E] bg-[#FFF7F2]"
                          : "border-black/10 hover:border-[#F1641E]"
                      }`}
                    >
                      <Icon name={active ? "check" : "box"} />
                      <span className="mt-5 block">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-heading text-2xl font-bold">Describe your product</h2>
              <div className="mt-6 grid gap-5">
                <label className="text-sm font-semibold">
                  Project name
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-black/10 p-4 outline-none focus:border-[#F1641E]"
                  />
                </label>
                <label className="text-sm font-semibold">
                  Details & finish requirements
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-2 min-h-32 w-full rounded-xl border border-black/10 p-4 outline-none focus:border-[#F1641E]"
                  />
                </label>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm font-semibold">
                    Dimensions
                    <input
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-black/10 p-4 outline-none focus:border-[#F1641E]"
                    />
                  </label>
                  <label className="text-sm font-semibold">
                    Material preferences
                    <input
                      value={materialPreferences}
                      onChange={(e) => setMaterialPreferences(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-black/10 p-4 outline-none focus:border-[#F1641E]"
                    />
                  </label>
                </div>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-black/20 bg-[#F7F1E8]/60 p-6 text-sm font-semibold hover:border-[#F1641E]">
                  <Icon name="upload" />
                  <span>{uploading ? "Uploading attachment..." : "Upload reference image or PDF spec"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>

                {files.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {files.map((f) => (
                      <span
                        key={f.url}
                        className="rounded-full bg-[#DCEFE5] px-3 py-1 text-xs font-semibold text-[#267153]"
                      >
                        ✓ {f.originalName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="font-heading text-2xl font-bold">Quantity, budget & destination</h2>
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                <label className="text-sm font-semibold">
                  Quantity needed
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="mt-2 w-full rounded-xl border border-black/10 p-4 outline-none focus:border-[#F1641E]"
                  />
                </label>
                <label className="text-sm font-semibold">
                  Target price per piece (USD)
                  <input
                    type="number"
                    min={1}
                    value={targetUnitUsd}
                    onChange={(e) => setTargetUnitUsd(Number(e.target.value))}
                    className="mt-2 w-full rounded-xl border border-black/10 p-4 outline-none focus:border-[#F1641E]"
                  />
                </label>
                <label className="text-sm font-semibold">
                  Destination country (2-letter ISO)
                  <select
                    value={destinationCountry}
                    onChange={(e) => setDestinationCountry(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-black/10 bg-white p-4 outline-none focus:border-[#F1641E]"
                  >
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="US">United States (US)</option>
                    <option value="PT">Portugal (PT)</option>
                    <option value="FR">France (FR)</option>
                    <option value="DE">Germany (DE)</option>
                    <option value="AE">United Arab Emirates (AE)</option>
                    <option value="AU">Australia (AU)</option>
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Preferred currency
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-black/10 bg-white p-4 outline-none focus:border-[#F1641E]"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </label>
              </div>
            </>
          )}

          {step === 4 && (
            <div className="py-4">
              <div className="text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#DCEFE5] text-[#267153]">
                  <Icon name="check" size={30} />
                </span>
                <h2 className="mt-5 font-heading text-3xl font-bold">Your brief is ready</h2>
                <p className="mx-auto mt-3 max-w-lg text-[#707070]">
                  Our sourcing specialists will review your requirements, assign a verified workshop, and issue a formal itemized quote.
                </p>
              </div>
              <div className="mt-7 grid gap-3 rounded-2xl bg-[#F7F1E8] p-5 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-[#707070]">Project</span>
                  <p className="font-bold">{title}</p>
                </div>
                <div>
                  <span className="text-xs text-[#707070]">Category & Qty</span>
                  <p className="font-bold">
                    {productType} · {quantity} pcs
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#707070]">Target Total Budget</span>
                  <p className="font-bold">
                    {currency} {(targetUnitUsd * quantity).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#707070]">Destination</span>
                  <p className="font-bold">{destinationCountry}</p>
                </div>
              </div>
              {!user && (
                <div className="mt-5 rounded-2xl border border-[#F1641E]/30 bg-[#FFF7F2] p-4 text-center text-sm">
                  Sign in as a <strong>Buyer</strong> to persist this brief to MongoDB and receive quotes.{" "}
                  <button onClick={onOpenAuth} className="font-bold text-[#F1641E] underline">
                    Sign in now
                  </button>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="mt-5 rounded-xl bg-[#FDE8E8] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="mt-10 flex justify-between border-t border-black/8 pt-6">
            <Button secondary onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1}>
              Back
            </Button>
            {step < 4 ? (
              <Button onClick={() => setStep(step + 1)}>
                Continue <Icon name="arrow" size={17} />
              </Button>
            ) : (
              <Button onClick={handleSubmitBrief} disabled={submitting}>
                {submitting ? "Submitting..." : "Submit sourcing brief"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  products?: Product[];
  artisans?: ArtisanProfile[];
  suggestedBrief?: { title: string; productType: string; description: string };
}

export function AssistantScreen({
  products,
  onSelectProduct,
  onCreateBriefFromAssistant,
}: {
  products: Product[];
  onSelectProduct: (p: Product) => void;
  onCreateBriefFromAssistant: (prefill: {
    title: string;
    productType: string;
    description: string;
  }) => void;
}) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: "user",
      content:
        "I'm furnishing a 20-room boutique hotel in Lisbon. I need carved walnut bedside tables, around $250–$420 each.",
    },
    {
      role: "assistant",
      content:
        "I found strong workshop matches in our verified Indian catalog. Jaipur Heritage Woodworks & Looms can produce custom solid wood consoles and bedside pieces with 6–7 week lead times. Remember that final commercial pricing requires an Artisan Atlas-approved quote.",
      products: products.slice(0, 2),
      suggestedBrief: {
        title: "20-room boutique hotel carved walnut bedside tables",
        productType: "Furniture",
        description:
          "40 carved walnut bedside tables for a 20-room boutique hotel in Lisbon, natural finish.",
      },
    },
  ]);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const historyPayload = turns.map((t) => ({ role: t.role, content: t.content }));
    setTurns((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.chatAssistant(trimmed, historyPayload);
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply,
          products: res.recommendedProducts,
          artisans: res.recommendedArtisans,
          suggestedBrief: res.suggestedBrief,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I could not reach the live Artisan Atlas AI service right now, but you can still convert your prompt directly into a custom sourcing brief.",
          products: products.slice(0, 2),
          suggestedBrief: {
            title: trimmed.slice(0, 80),
            productType: "Furniture",
            description: trimmed,
          },
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-72px)] max-w-[1440px] lg:grid-cols-[320px_1fr]">
      <aside className="hidden border-r border-black/8 bg-[#F7F1E8]/60 p-7 lg:block">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#F1641E] text-white">
            <Icon name="spark" />
          </span>
          <div>
            <p className="font-heading font-bold">Sourcing Assistant</p>
            <p className="text-xs text-[#707070]">Powered by Artisan Atlas AI</p>
          </div>
        </div>
        <button
          onClick={() =>
            setTurns([
              {
                role: "assistant",
                content:
                  "Ask me about Indian workshops, MOQs, lead times, furniture, handloom textiles, brass lighting, or ceramics.",
              },
            ])
          }
          className="mt-8 w-full rounded-full border border-black/10 bg-white px-4 py-3 text-sm font-bold hover:border-[#F1641E]"
        >
          + New conversation
        </button>
        <p className="mt-8 text-xs font-bold uppercase tracking-wider text-[#707070]">
          Suggested prompts
        </p>
        <div className="mt-3 space-y-2">
          {[
            "Need 40 carved walnut bedside tables for Lisbon hotel",
            "Find block-print Chanderi cushions with MOQ under 25",
            "Brass table lamps with UL/CE wiring from Moradabad",
          ].map((prompt) => (
            <button
              key={prompt}
              onClick={() => sendPrompt(prompt)}
              className="w-full rounded-xl bg-white p-3 text-left text-xs font-semibold hover:border hover:border-[#F1641E]"
            >
              {prompt}
            </button>
          ))}
        </div>
      </aside>

      <section className="flex flex-col">
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-10">
          {turns.map((turn, idx) =>
            turn.role === "user" ? (
              <div
                key={idx}
                className="ml-auto max-w-2xl rounded-2xl bg-[#F4F4F2] p-4 text-sm leading-relaxed"
              >
                {turn.content}
              </div>
            ) : (
              <div key={idx} className="max-w-3xl">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#F1641E]">
                  <Icon name="spark" size={17} /> Artisan Atlas AI
                </div>
                <p className="leading-relaxed text-[#333]">{turn.content}</p>
                {turn.products && turn.products.length > 0 && (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    {turn.products.slice(0, 2).map((p, i) => (
                      <ProductCard
                        key={p._id}
                        product={p}
                        index={i}
                        onSelect={() => onSelectProduct(p)}
                      />
                    ))}
                  </div>
                )}
                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    onClick={() => sendPrompt("What are typical shipping lead times and deposit terms?")}
                    className="rounded-full border border-[#F1641E]/30 bg-[#FFF7F2] px-4 py-2 text-sm font-semibold text-[#C94C0D]"
                  >
                    What about shipping & terms?
                  </button>
                  {turn.suggestedBrief && (
                    <button
                      onClick={() => onCreateBriefFromAssistant(turn.suggestedBrief!)}
                      className="rounded-full border border-[#F1641E]/30 bg-[#FFF7F2] px-4 py-2 text-sm font-semibold text-[#C94C0D]"
                    >
                      Create a sourcing brief
                    </button>
                  )}
                </div>
              </div>
            ),
          )}
          {loading && (
            <div className="text-sm font-semibold text-[#707070]">
              Artisan Atlas AI is matching verified workshops...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="sticky bottom-0 border-t border-black/8 bg-white p-4"
        >
          <div className="mx-auto flex max-w-4xl items-center gap-3 rounded-full border border-black/15 px-5 py-3 shadow-sm">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 outline-none"
              placeholder="Ask about products, pricing, MOQs, or production…"
            />
            <button type="submit" disabled={loading} className="text-[#F1641E]">
              <Icon name="send" />
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
