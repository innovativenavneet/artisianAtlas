import { useEffect, useRef, useState } from "react";
import { api } from "../api/client.ts";
import { extractStructuredBriefFromPrompt } from "../data/catalog.ts";
import { formatMoney, Icon } from "./ui.tsx";
import type { SourcingStartContext } from "../screens/DiscoverScreens.tsx";
import type { ArtisanProfile, Product, Screen } from "../types.ts";

interface PopMessage {
  role: "user" | "assistant";
  content: string;
  suggestedPromptForSourcing?: string;
}

export function FloatingAiAssistant({
  currentScreen,
  selectedProduct,
  selectedArtisan,
  allProducts,
  onSelectProduct,
  onLaunchCustomSourcing,
}: {
  currentScreen: Screen;
  selectedProduct: Product | null;
  selectedArtisan: ArtisanProfile | null;
  allProducts: Product[];
  onSelectProduct: (p: Product) => void;
  onLaunchCustomSourcing: (ctx: SourcingStartContext) => void;
}) {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<PopMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const contextWelcome = (() => {
    if (currentScreen === "product" && selectedProduct) {
      return `Hi! You're viewing **${selectedProduct.name}** (${formatMoney(selectedProduct.baseAmountMinor, selectedProduct.currency)} est., MOQ ${selectedProduct.minOrderQuantity}). Ask about materials, customization, or turn this into a custom sourcing brief.`;
    }
    if (currentScreen === "artisan" && selectedArtisan) {
      return `Hi! You're viewing **${selectedArtisan.businessName}** in ${selectedArtisan.location}. Ask about their craft capabilities or start a custom sourcing request.`;
    }
    if (currentScreen === "stories") {
      return "Hi! Exploring Objects with Story? Ask about any regional Indian craft technique or request a custom-sized version of a featured piece.";
    }
    return "Hi! I'm the Artisan Atlas AI Assistant. Ask about Indian craft categories, MOQs, lead times, or describe what you want to source.";
  })();

  const suggestedPrompts = (() => {
    if (currentScreen === "product" && selectedProduct) {
      return [
        `Can "${selectedProduct.name}" be customized in custom dimensions?`,
        `Start custom sourcing for 25 units of ${selectedProduct.name}`,
        `What is the typical lead time and MOQ for ${selectedProduct.name}?`,
      ];
    }
    if (currentScreen === "artisan" && selectedArtisan) {
      return [
        `What custom B2B orders can ${selectedArtisan.businessName} produce?`,
        `Start custom sourcing with ${selectedArtisan.businessName}`,
      ];
    }
    return [
      "Need 40 carved walnut bedside tables for a Lisbon boutique hotel",
      "What are typical MOQs for Chanderi cushions and brass lamps?",
      "Help me source hand-knotted Bikaner wool rugs in custom sizes",
    ];
  })();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  function looksLikeCustomSourcingIntent(text: string): boolean {
    const lower = text.toLowerCase();
    return (
      lower.includes("source ") ||
      lower.includes("sourcing") ||
      lower.includes("custom order") ||
      lower.includes("quote") ||
      /\b\d{1,4}\s*(?:pcs|pieces|units|tables|chairs|lamps|rugs|cushions|rooms)\b/i.test(lower)
    );
  }

  async function handleSend(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const contextPrefix =
      currentScreen === "product" && selectedProduct
        ? `[Viewing product: ${selectedProduct.name} (${selectedProduct.category}), MOQ ${selectedProduct.minOrderQuantity}, est. ${formatMoney(selectedProduct.baseAmountMinor, selectedProduct.currency)}] `
        : currentScreen === "artisan" && selectedArtisan
          ? `[Viewing workshop: ${selectedArtisan.businessName} in ${selectedArtisan.location}] `
          : "";

    const historyPayload = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.chatAssistant(`${contextPrefix}${trimmed}`, historyPayload);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply,
          suggestedPromptForSourcing: trimmed,
        },
      ]);
    } catch {
      const parsed = extractStructuredBriefFromPrompt(trimmed);
      const localMatch = allProducts.find((p) =>
        p.category.toLowerCase().includes(parsed.brief.productType.toLowerCase()),
      );
      const fallbackReply = localMatch
        ? `For ${parsed.brief.productType}, workshops like ${localMatch.artisan?.businessName ?? "our partners"} offer customizable pieces such as "${localMatch.name}" (indicative estimate ${formatMoney(localMatch.baseAmountMinor, localMatch.currency)}, MOQ ${localMatch.minOrderQuantity}, ~${localMatch.leadTimeDays ?? 30}d lead). Click below to turn this into a guided custom sourcing brief.`
        : "I can help turn your request into a structured custom sourcing brief so an Indian workshop can prepare an itemized formal quote.";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: fallbackReply,
          suggestedPromptForSourcing: trimmed,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleStartSourcingFromText(promptText: string) {
    const parsed = extractStructuredBriefFromPrompt(promptText);
    setOpen(false);
    onLaunchCustomSourcing({
      initialPrompt: promptText,
      productType:
        currentScreen === "product" && selectedProduct
          ? selectedProduct.category
          : parsed.brief.productType,
      title: parsed.brief.title,
      materials:
        currentScreen === "product" && selectedProduct
          ? selectedProduct.materials.join(", ")
          : parsed.brief.materialPreferences,
      dimensions:
        currentScreen === "product" && selectedProduct
          ? selectedProduct.dimensions
          : parsed.brief.dimensions,
      quantity: parsed.brief.quantity,
      targetUnitBudgetUsd: parsed.brief.targetUnitBudgetUsd,
      sourceLabel: selectedProduct?.name ?? selectedArtisan?.businessName ?? "AI Assistant",
    });
  }

  return (
    <>
      {/* Discreet Floating Launcher */}
      {(!open || minimized) && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
          aria-label="Open Artisan Atlas AI Assistant"
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-[#222] px-3.5 py-2.5 text-xs font-semibold text-white shadow-[0_12px_32px_rgba(34,34,34,0.28)] transition hover:-translate-y-0.5 hover:bg-[#F1641E] sm:bottom-5 sm:right-5 sm:gap-2.5 sm:px-4 sm:py-3 sm:text-sm"
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#F1641E] text-white">
            <Icon name="spark" size={14} />
          </span>
          <span>Ask AI Sourcing</span>
        </button>
      )}

      {/* Polished Chat Pop-up Drawer */}
      {open && !minimized && (
        <section
          role="dialog"
          aria-label="Artisan Atlas AI Sourcing Assistant"
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[85dvh] flex-col overflow-hidden rounded-[24px] border border-black/10 bg-[#FFFDF9] shadow-[0_24px_70px_rgba(25,20,15,0.22)] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-h-[82dvh] sm:w-[410px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-black/8 bg-[#FFF9F1] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#F1641E] text-white">
                <Icon name="spark" size={16} />
              </span>
              <div>
                <p className="font-heading text-sm font-bold text-[#222]">Artisan Atlas AI Assistant</p>
                <p className="text-[11px] text-[#707070]">
                  {currentScreen === "product" && selectedProduct
                    ? `Context: ${selectedProduct.name}`
                    : currentScreen === "artisan" && selectedArtisan
                      ? `Context: ${selectedArtisan.businessName}`
                      : "B2B Craft & Sourcing Guide"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMinimized(true)}
                aria-label="Minimize AI Assistant"
                className="grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-[#5c5852] hover:bg-black/5"
              >
                —
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
                className="grid h-8 w-8 place-items-center rounded-full text-[#5c5852] hover:bg-black/5"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3.5 overflow-y-auto p-4 text-sm">
            <div className="rounded-2xl bg-[#F7F1E8] p-3.5 text-xs leading-relaxed text-[#333]">
              {contextWelcome.replace(/\*\*/g, "")}
            </div>

            {messages.length === 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#707070]">
                  Suggested prompts
                </p>
                {suggestedPrompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSend(p)}
                    className="block w-full rounded-xl border border-black/8 bg-white px-3 py-2 text-left text-xs font-medium text-[#333] hover:border-[#F1641E]"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, idx) =>
              m.role === "user" ? (
                <div
                  key={idx}
                  className="ml-auto max-w-[85%] rounded-2xl bg-[#222] px-3.5 py-2.5 text-xs leading-relaxed text-white"
                >
                  {m.content}
                </div>
              ) : (
                <div key={idx} className="space-y-2">
                  <div className="rounded-2xl border border-black/8 bg-white p-3.5 text-xs leading-relaxed text-[#333]">
                    {m.content}
                  </div>
                  {m.suggestedPromptForSourcing && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartSourcingFromText(m.suggestedPromptForSourcing!)}
                        className="rounded-full bg-[#FFF1E8] px-3 py-1.5 text-[11px] font-bold text-[#C94C0D] hover:bg-[#F3D5C0]"
                      >
                        Start Custom Sourcing Brief →
                      </button>
                      {currentScreen === "product" && selectedProduct && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProduct(selectedProduct);
                            setOpen(false);
                          }}
                          className="rounded-full bg-[#F4F4F2] px-3 py-1.5 text-[11px] font-semibold text-[#555]"
                        >
                          View specs
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ),
            )}

            {loading && (
              <p className="text-xs font-semibold text-[#F1641E]">
                Artisan Atlas AI is checking catalog & craft details...
              </p>
            )}
          </div>

          {/* Input & Quick Launch */}
          <div className="border-t border-black/8 bg-white p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (looksLikeCustomSourcingIntent(input) && messages.length === 0) {
                  // Offer both quick reply or direct launch; let's reply in chat with instant CTA, or if user asks directly
                  void handleSend(input);
                } else {
                  void handleSend(input);
                }
              }}
              className="flex items-center gap-2 rounded-full border border-black/15 px-3.5 py-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Ask AI Assistant"
                placeholder="Ask about crafts, MOQs, or custom sourcing..."
                className="min-w-0 flex-1 bg-transparent text-sm outline-none sm:text-xs"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="text-[#F1641E] disabled:opacity-40"
              >
                <Icon name="send" size={16} />
              </button>
            </form>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#707070]">
              <span>Estimates only · Not binding quotes</span>
              <button
                type="button"
                onClick={() =>
                  handleStartSourcingFromText(
                    input.trim() ||
                      messages.find((m) => m.role === "user")?.content ||
                      (selectedProduct
                        ? `Custom sourcing request for ${selectedProduct.name}`
                        : "I want to start a custom sourcing brief"),
                  )
                }
                className="font-bold text-[#F1641E] hover:underline"
              >
                Open Guided Sourcing →
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
