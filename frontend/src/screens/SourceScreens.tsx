import { useEffect, useState } from "react";
import { api, ApiError } from "../api/client.ts";
import { extractStructuredBriefFromPrompt } from "../data/catalog.ts";
import { Button, Icon, ProductCard } from "../components/ui.tsx";
import type { SourcingStartContext } from "./DiscoverScreens.tsx";
import type {
  ArtisanProfile,
  AuthUser,
  Product,
  SourcingRequest,
  SourcingRequestFile,
  StructuredSourcingBrief,
} from "../types.ts";

export const PENDING_SOURCING_STORAGE_KEY = "gc_pending_sourcing_flow";

export interface PendingSourcingDraft {
  prompt: string;
  context?: SourcingStartContext | null;
  awaitingAuth: boolean;
  savedAt: string;
}

export function savePendingSourcingDraft(draft: PendingSourcingDraft) {
  try {
    localStorage.setItem(PENDING_SOURCING_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

export function loadPendingSourcingDraft(): PendingSourcingDraft | null {
  try {
    const raw = localStorage.getItem(PENDING_SOURCING_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingSourcingDraft;
  } catch {
    return null;
  }
}

export function clearPendingSourcingDraft() {
  try {
    localStorage.removeItem(PENDING_SOURCING_STORAGE_KEY);
  } catch {
    // ignore
  }
}

interface GuidedMessage {
  role: "user" | "assistant";
  content: string;
  recommendedProducts?: Product[];
  recommendedArtisans?: ArtisanProfile[];
  isFallback?: boolean;
}

const EXAMPLE_PROMPTS = [
  "I'm furnishing a 20-room boutique hotel in Lisbon and need 40 hand-carved walnut bedside tables, 55 × 45 × 60 cm, around $260 each within 8 weeks.",
  "Looking for 3 hand-knotted Bikaner wool lobby rugs (300 × 400 cm) in muted terracotta and indigo for a London hospitality project.",
  "Need 30 antique spun-brass table lamps from Moradabad with CE 230V wiring and linen shades, target ~$95 each.",
];

const CATEGORIES = [
  "Furniture",
  "Rugs & Carpets",
  "Textiles",
  "Lighting",
  "Ceramics",
  "Wooden Crafts",
  "Home Décor",
  "Other",
];

export function SourcingScreen({
  user,
  startContext,
  briefProducts,
  allProducts,
  redirectNotice,
  onClearBriefProducts,
  onSelectProduct,
  onRequireAuth,
  onCreated,
}: {
  user: AuthUser | null;
  startContext?: SourcingStartContext | null;
  briefProducts: Product[];
  allProducts: Product[];
  redirectNotice?: string | null;
  onClearBriefProducts: () => void;
  onSelectProduct: (p: Product) => void;
  onRequireAuth: (reason: string) => void;
  onCreated: (req: SourcingRequest, isDemoLocal?: boolean) => void;
}) {
  const savedDraft = loadPendingSourcingDraft();

  const initialPromptText =
    startContext?.initialPrompt ||
    savedDraft?.prompt ||
    (briefProducts.length > 0
      ? `I'd like to source ${briefProducts.map((p) => `${p.minOrderQuantity}× ${p.name}`).join(" and ")} for my upcoming project.`
      : "");

  const [promptInput, setPromptInput] = useState(initialPromptText);
  const [submittedFirstPrompt, setSubmittedFirstPrompt] = useState<string>(
    savedDraft?.prompt ?? "",
  );
  const [phase, setPhase] = useState<"intake" | "auth_gate" | "structured">(
    user && savedDraft?.prompt ? "structured" : savedDraft?.awaitingAuth ? "auth_gate" : "intake",
  );

  const [messages, setMessages] = useState<GuidedMessage[]>([]);
  const [followUpInput, setFollowUpInput] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiOfflineFallback, setAiOfflineFallback] = useState(false);

  const [brief, setBrief] = useState<StructuredSourcingBrief>(() => {
    const extracted = extractStructuredBriefFromPrompt(
      savedDraft?.prompt || initialPromptText,
      startContext ?? savedDraft?.context,
    );
    return extracted.brief;
  });

  const [files, setFiles] = useState<SourcingRequestFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync incoming startContext (e.g. from Product Detail / Stories / Floating AI)
  useEffect(() => {
    if (startContext?.initialPrompt) {
      setPromptInput(startContext.initialPrompt);
      if (user && phase === "intake") {
        // Keep user at Phase 1 so they confirm/submit the first prompt intentionally
        setSubmittedFirstPrompt("");
      }
    }
  }, [startContext]);

  // Resume automatically after login/signup when a saved prompt is waiting!
  useEffect(() => {
    const draft = loadPendingSourcingDraft();
    if (user && draft?.prompt) {
      setSubmittedFirstPrompt(draft.prompt);
      setPromptInput(draft.prompt);
      setPhase("structured");
      void runAiStructuring(draft.prompt, draft.context ?? startContext);
    } else if (!user && phase === "structured") {
      // Guard: cannot remain on structured brief step without auth
      setPhase(submittedFirstPrompt ? "auth_gate" : "intake");
    }
  }, [user?.id]);

  async function runAiStructuring(
    promptText: string,
    ctx?: SourcingStartContext | null,
    isFollowUp = false,
  ) {
    setAiBusy(true);
    setError(null);

    const baseCombined = isFollowUp
      ? `${submittedFirstPrompt}\nAdditional details: ${promptText}`
      : promptText;

    const extracted = extractStructuredBriefFromPrompt(baseCombined, ctx);
    setBrief((prev) => ({
      ...extracted.brief,
      // Preserve user edits if this is a follow-up that only adds missing fields
      title: isFollowUp && prev.title ? prev.title : extracted.brief.title,
      dimensions:
        extracted.brief.dimensions !== "Standard / To be confirmed with sample"
          ? extracted.brief.dimensions
          : prev.dimensions || extracted.brief.dimensions,
      description: baseCombined,
    }));

    const historyForApi = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: "user", content: promptText }]);

    try {
      const res = await api.chatAssistant(promptText, historyForApi);
      setAiOfflineFallback(false);
      const matched =
        res.recommendedProducts && res.recommendedProducts.length > 0
          ? res.recommendedProducts
          : allProducts
              .filter((p) => p.category.toLowerCase().includes(extracted.brief.productType.toLowerCase()))
              .slice(0, 2);

      const explanation = `${res.reply}\n\n${extracted.followUpQuestion} (Note: all suggested pricing and artisan matches are indicative estimates until confirmed by a formal workshop quote.)`;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: explanation,
          recommendedProducts: matched,
          recommendedArtisans: res.recommendedArtisans,
        },
      ]);
    } catch {
      setAiOfflineFallback(true);
      const localMatches = allProducts
        .filter((p) => p.category.toLowerCase().includes(extracted.brief.productType.toLowerCase()))
        .slice(0, 2);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          isFallback: true,
          content: `Live AI service is currently unreachable, so I used our guided brief extractor to organize your request into a structured brief below.\n\n${extracted.followUpQuestion} Indicative estimates are shown for planning only until confirmed by an artisan workshop.`,
          recommendedProducts: localMatches.length > 0 ? localMatches : allProducts.slice(0, 2),
        },
      ]);
    } finally {
      setAiBusy(false);
    }
  }

  async function handleFirstPromptSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = promptInput.trim();
    if (cleaned.length < 8) {
      setError("Please describe what you want to source (at least a short sentence, e.g. product type, quantity, or style).");
      return;
    }
    setError(null);
    setSubmittedFirstPrompt(cleaned);

    if (!user) {
      savePendingSourcingDraft({
        prompt: cleaned,
        context: startContext ?? null,
        awaitingAuth: true,
        savedAt: new Date().toISOString(),
      });
      setPhase("auth_gate");
      onRequireAuth(
        "Your sourcing prompt is saved! Sign in or create a free buyer account to continue with our AI Sourcing Assistant.",
      );
      return;
    }

    savePendingSourcingDraft({
      prompt: cleaned,
      context: startContext ?? null,
      awaitingAuth: false,
      savedAt: new Date().toISOString(),
    });
    setPhase("structured");
    setMessages([]);
    await runAiStructuring(cleaned, startContext, false);
  }

  async function handleFollowUpSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = followUpInput.trim();
    if (!cleaned || aiBusy) return;
    setFollowUpInput("");
    await runAiStructuring(cleaned, startContext, true);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      onRequireAuth("Sign in to attach reference images or PDF specs to your sourcing brief.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const uploaded = await api.uploadFile(file, "sourcing-briefs");
      setFiles((prev) => [...prev, uploaded]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "File upload failed (backend may be offline)");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmitBrief(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !submittedFirstPrompt) {
      setPhase("intake");
      return;
    }
    if (!brief.title.trim() || brief.title.trim().length < 3) {
      setError("Please provide a project title (at least 3 characters).");
      return;
    }
    if (!brief.description.trim() || brief.description.trim().length < 10) {
      setError("Please include at least 10 characters in the description.");
      return;
    }

    if (user.role !== "BUYER") {
      setError(
        `You are currently signed in as ${user.role}. Only Buyer accounts can submit sourcing briefs—switch to a Buyer account via Sign In or register a Buyer profile.`,
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    const fullDescription = [
      brief.description.trim(),
      brief.designStyle ? `Design style: ${brief.designStyle}` : "",
      brief.customizationRequirements ? `Customization: ${brief.customizationRequirements}` : "",
      brief.targetTimeline ? `Target timeline: ${brief.targetTimeline}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const created = await api.createSourcingRequest({
        title: brief.title.trim(),
        description: fullDescription,
        productType: brief.productType,
        quantity: Math.max(1, Number(brief.quantity) || 1),
        dimensions: brief.dimensions.trim(),
        materialPreferences: brief.materialPreferences.trim(),
        targetBudgetMinor: Math.max(
          0,
          Math.round((Number(brief.targetUnitBudgetUsd) || 0) * (Number(brief.quantity) || 1) * 100),
        ),
        currency: brief.currency || "USD",
        destinationCountry: brief.destinationCountry.toUpperCase().slice(0, 2) || "US",
        files,
      });
      clearPendingSourcingDraft();
      onClearBriefProducts();
      onCreated(created, false);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        // Safe demo fallback when backend server is offline in static preview
        const demoReq: SourcingRequest = {
          _id: `demo-req-${Date.now()}`,
          buyerCompanyId: user.companyId || "demo-company",
          requesterUserId: user.id,
          assignedArtisanId: null,
          title: brief.title.trim(),
          description: fullDescription,
          productType: brief.productType,
          quantity: Math.max(1, Number(brief.quantity) || 1),
          dimensions: brief.dimensions.trim(),
          materialPreferences: brief.materialPreferences.trim(),
          targetBudgetMinor: Math.max(
            0,
            Math.round((Number(brief.targetUnitBudgetUsd) || 0) * (Number(brief.quantity) || 1) * 100),
          ),
          currency: brief.currency || "USD",
          destinationCountry: brief.destinationCountry.toUpperCase().slice(0, 2) || "US",
          status: "OPEN",
          files,
          createdAt: new Date().toISOString(),
        };
        clearPendingSourcingDraft();
        onClearBriefProducts();
        onCreated(demoReq, true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetFlow() {
    clearPendingSourcingDraft();
    setSubmittedFirstPrompt("");
    setMessages([]);
    setPhase("intake");
    setError(null);
  }

  // Enforced Guard: never render structured brief without both authenticated user and submitted first prompt
  const effectivePhase =
    phase === "structured" && (!user || !submittedFirstPrompt)
      ? submittedFirstPrompt
        ? "auth_gate"
        : "intake"
      : phase;

  return (
    <main className="min-h-[calc(100vh-74px)] bg-[#F7F1E8] px-4 py-7 sm:px-5 sm:py-10 lg:px-10">
      <div className="mx-auto max-w-5xl">
        {/* Progress Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#F1641E]">
              Guided AI Custom Sourcing
            </p>
            <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-.04em] sm:text-3xl md:text-4xl">
              {effectivePhase === "intake"
                ? "Describe what you want to source"
                : effectivePhase === "auth_gate"
                  ? "Sign in to continue your brief"
                  : "Review & customize your AI-structured brief"}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold sm:gap-2">
            {[
              ["1. Describe", effectivePhase === "intake"],
              ["2. Account", effectivePhase === "auth_gate"],
              ["3. AI Brief & Submit", effectivePhase === "structured"],
            ].map(([label, active]) => (
              <span
                key={String(label)}
                className={`rounded-full px-3 py-1.5 ${
                  active ? "bg-[#222] text-white" : "bg-white/80 text-[#707070]"
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {redirectNotice && (
          <div className="mb-6 rounded-2xl border border-[#F1641E]/30 bg-[#FFF7F2] px-5 py-3.5 text-sm font-medium text-[#9C3B0B]">
            {redirectNotice}
          </div>
        )}

        {briefProducts.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <strong className="text-[#222]">Sourcing Brief Tray:</strong>
              {briefProducts.map((p) => (
                <span key={p._id} className="rounded-full bg-[#DCEFE5] px-3 py-1 font-semibold text-[#267153]">
                  {p.name} (MOQ {p.minOrderQuantity})
                </span>
              ))}
            </div>
            <button
              onClick={onClearBriefProducts}
              className="text-xs font-bold text-[#707070] hover:text-[#222]"
            >
              Clear tray
            </button>
          </div>
        )}

        {/* PHASE 1: Natural-Language AI Prompt Intake */}
        {effectivePhase === "intake" && (
          <section className="rounded-[22px] bg-white p-5 shadow-[0_18px_55px_rgba(40,30,20,.07)] sm:rounded-[26px] sm:p-6 md:p-10">
            <div className="flex items-start gap-3 sm:gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F1641E] text-white sm:h-11 sm:w-11">
                <Icon name="spark" size={20} />
              </span>
              <div className="min-w-0">
                <h2 className="font-heading text-xl font-bold sm:text-2xl">
                  Tell our AI Sourcing Assistant what you&apos;re building
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5c5852]">
                  Describe the furniture, rug, lighting, ceramics, or décor piece in plain English—mention approximate quantity, materials, dimensions, target budget, or destination country if you know them.
                </p>
              </div>
            </div>

            <form onSubmit={handleFirstPromptSubmit} className="mt-7">
              <label htmlFor="ai-first-prompt" className="block text-xs font-bold uppercase tracking-wider text-[#707070]">
                Your custom sourcing prompt
              </label>
              <textarea
                id="ai-first-prompt"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                rows={4}
                placeholder="Example: I need 35 hand-carved walnut bedside tables for a boutique hotel in Lisbon, around $260 each, delivered in 8 weeks..."
                className="mt-2 w-full rounded-2xl border border-black/15 bg-[#FFFDF9] p-4 text-sm leading-relaxed outline-none focus:border-[#F1641E]"
              />

              {error && (
                <p className="mt-3 rounded-xl bg-[#FDE8E8] px-4 py-2.5 text-xs font-semibold text-[#B91C1C]">
                  {error}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#707070]">
                  {user
                    ? `Signed in as ${user.name} (${user.role}) — AI will structure your brief immediately.`
                    : "Next step: quick sign-in or account creation so we can save and structure your brief."}
                </p>
                <Button type="submit" className="w-full sm:w-auto">
                  Continue with AI Assistant <Icon name="arrow" size={16} />
                </Button>
              </div>
            </form>

            <div className="mt-8 border-t border-black/8 pt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#707070]">
                Try an example project prompt
              </p>
              <div className="mt-3 grid gap-2.5 md:grid-cols-3">
                {EXAMPLE_PROMPTS.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => {
                      setPromptInput(ex);
                      setError(null);
                    }}
                    className="rounded-xl border border-black/8 bg-[#FFF9F1] p-3.5 text-left text-xs leading-relaxed text-[#4f4b47] transition hover:border-[#F1641E]"
                  >
                    &ldquo;{ex}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* PHASE 2: Auth Gate preserving the first prompt */}
        {effectivePhase === "auth_gate" && (
          <section className="rounded-[22px] bg-white p-5 shadow-[0_18px_55px_rgba(40,30,20,.07)] sm:rounded-[26px] sm:p-7 md:p-10">
            <div className="mx-auto max-w-2xl text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#FFF1E8] text-[#F1641E]">
                <Icon name="user" size={26} />
              </span>
              <h2 className="mt-5 font-heading text-2xl font-bold sm:text-3xl">
                Sign in or create an account to continue
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5c5852]">
                Your initial sourcing prompt is safely preserved. Once you sign in, our AI Sourcing Assistant will extract your project specs, ask any needed follow-up questions, and prepare your brief for formal artisan quoting.
              </p>

              <div className="mt-6 rounded-2xl border border-black/8 bg-[#F7F1E8] p-5 text-left">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#707070]">
                  Saved prompt (preserved across sign-in & refresh)
                </p>
                <p className="mt-2 text-sm font-medium text-[#222]">&ldquo;{submittedFirstPrompt}&rdquo;</p>
              </div>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button
                  onClick={() =>
                    onRequireAuth(
                      "Sign in or register as a Buyer to resume your saved sourcing prompt.",
                    )
                  }
                >
                  Sign in / Create Account <Icon name="arrow" size={16} />
                </Button>
                <Button secondary onClick={() => setPhase("intake")}>
                  ← Edit initial prompt
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* PHASE 3: Post-Auth AI Conversation + Editable Structured Brief */}
        {effectivePhase === "structured" && (
          <div className="grid gap-6 lg:grid-cols-[.95fr_1.05fr]">
            {/* Left column: AI Guided Conversation & Recommendations */}
            <section className="flex min-w-0 flex-col rounded-[22px] bg-white p-5 shadow-[0_15px_50px_rgba(40,30,20,.06)] sm:rounded-[26px] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-[#F1641E] text-white">
                    <Icon name="spark" size={17} />
                  </span>
                  <div>
                    <h2 className="font-heading text-lg font-bold">AI Sourcing Specialist</h2>
                    <p className="text-[11px] text-[#707070]">
                      {aiOfflineFallback
                        ? "Guided offline fallback active"
                        : "Live brief analysis & workshop suggestions"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResetFlow}
                  className="text-xs font-bold text-[#707070] hover:text-[#F1641E]"
                >
                  Start new prompt
                </button>
              </div>

              <div className="my-5 max-h-[380px] flex-1 space-y-4 overflow-y-auto pr-1 sm:max-h-[540px]">
                {messages.map((m, idx) =>
                  m.role === "user" ? (
                    <div
                      key={idx}
                      className="ml-auto max-w-[90%] rounded-2xl bg-[#F4F4F2] px-4 py-3 text-sm text-[#222]"
                    >
                      {m.content}
                    </div>
                  ) : (
                    <div key={idx} className="space-y-3">
                      <div className="rounded-2xl border border-[#F1641E]/20 bg-[#FFF9F1] p-4 text-sm leading-relaxed text-[#333] whitespace-pre-line">
                        {m.content}
                      </div>
                      {m.recommendedProducts && m.recommendedProducts.length > 0 && (
                        <div>
                          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#707070]">
                            Indicative catalog matches (estimates only)
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {m.recommendedProducts.slice(0, 2).map((p, i) => (
                              <ProductCard
                                key={p._id}
                                product={p}
                                index={i}
                                onSelect={() => onSelectProduct(p)}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ),
                )}
                {aiBusy && (
                  <p className="text-xs font-semibold text-[#F1641E]">
                    Analyzing your specs and extracting structured fields...
                  </p>
                )}
              </div>

              <form onSubmit={handleFollowUpSubmit} className="border-t border-black/8 pt-4">
                <label htmlFor="ai-followup" className="block text-xs font-bold text-[#707070]">
                  Add details or answer AI follow-up
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="ai-followup"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    placeholder="e.g., 60×45×60 cm, matte walnut oil, deliver to UK in 8 weeks..."
                    className="min-w-0 flex-1 rounded-full border border-black/15 px-4 py-2.5 text-sm outline-none focus:border-[#F1641E]"
                  />
                  <Button type="submit" disabled={aiBusy} className="w-full px-4 py-2.5 sm:w-auto">
                    Update
                  </Button>
                </div>
              </form>
            </section>

            {/* Right column: Structured Editable Sourcing Brief */}
            <form
              onSubmit={handleSubmitBrief}
              className="min-w-0 rounded-[22px] bg-white p-5 shadow-[0_15px_50px_rgba(40,30,20,.06)] sm:rounded-[26px] sm:p-6 md:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#F1641E]">
                    Structured Sourcing Brief
                  </p>
                  <h2 className="font-heading text-xl font-bold">Review & refine specifications</h2>
                </div>
                <span className="rounded-full bg-[#DCEFE5] px-3 py-1 text-[11px] font-bold text-[#267153]">
                  Editable before submit
                </span>
              </div>

              <div className="mt-5 grid gap-4">
                <label className="text-xs font-bold text-[#4f4b47]">
                  Project Title *
                  <input
                    required
                    value={brief.title}
                    onChange={(e) => setBrief({ ...brief, title: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-bold text-[#4f4b47]">
                    Product Category
                    <select
                      value={brief.productType}
                      onChange={(e) => setBrief({ ...brief, productType: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-white p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-[#4f4b47]">
                    Design / Style
                    <input
                      value={brief.designStyle}
                      onChange={(e) => setBrief({ ...brief, designStyle: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-bold text-[#4f4b47]">
                    Dimensions
                    <input
                      value={brief.dimensions}
                      onChange={(e) => setBrief({ ...brief, dimensions: e.target.value })}
                      placeholder="e.g., 55 × 45 × 60 cm"
                      className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    />
                  </label>

                  <label className="text-xs font-bold text-[#4f4b47]">
                    Materials & Finish
                    <input
                      value={brief.materialPreferences}
                      onChange={(e) => setBrief({ ...brief, materialPreferences: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="text-xs font-bold text-[#4f4b47]">
                    Quantity *
                    <input
                      required
                      type="number"
                      min={1}
                      value={brief.quantity}
                      onChange={(e) => setBrief({ ...brief, quantity: Number(e.target.value) })}
                      className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    />
                  </label>

                  <label className="text-xs font-bold text-[#4f4b47]">
                    Target / Unit ({brief.currency})
                    <input
                      type="number"
                      min={1}
                      value={brief.targetUnitBudgetUsd}
                      onChange={(e) =>
                        setBrief({ ...brief, targetUnitBudgetUsd: Number(e.target.value) })
                      }
                      className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    />
                  </label>

                  <label className="text-xs font-bold text-[#4f4b47]">
                    Destination
                    <select
                      value={brief.destinationCountry}
                      onChange={(e) => setBrief({ ...brief, destinationCountry: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-white p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    >
                      <option value="GB">United Kingdom (GB)</option>
                      <option value="US">United States (US)</option>
                      <option value="PT">Portugal (PT)</option>
                      <option value="FR">France (FR)</option>
                      <option value="DE">Germany (DE)</option>
                      <option value="AE">UAE (AE)</option>
                      <option value="AU">Australia (AU)</option>
                      <option value="CA">Canada (CA)</option>
                    </select>
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-bold text-[#4f4b47]">
                    Customization Requirements
                    <input
                      value={brief.customizationRequirements}
                      onChange={(e) =>
                        setBrief({ ...brief, customizationRequirements: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    />
                  </label>

                  <label className="text-xs font-bold text-[#4f4b47]">
                    Target Timeline
                    <input
                      value={brief.targetTimeline}
                      onChange={(e) => setBrief({ ...brief, targetTimeline: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                    />
                  </label>
                </div>

                <label className="text-xs font-bold text-[#4f4b47]">
                  Detailed Brief Notes *
                  <textarea
                    required
                    rows={3}
                    value={brief.description}
                    onChange={(e) => setBrief({ ...brief, description: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-black/12 p-3 text-sm font-normal text-[#222] outline-none focus:border-[#F1641E]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-black/20 bg-[#F7F1E8]/70 p-4 text-xs font-semibold hover:border-[#F1641E]">
                  <Icon name="upload" size={16} />
                  <span>
                    {uploading ? "Uploading attachment..." : "Upload reference image or PDF spec (optional)"}
                  </span>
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

                <div className="rounded-xl bg-[#FFF9F1] p-3.5 text-xs text-[#5c5852]">
                  <strong>Indicative target budget:</strong> {brief.currency}{" "}
                  {((Number(brief.targetUnitBudgetUsd) || 0) * (Number(brief.quantity) || 1)).toLocaleString()}{" "}
                  total (estimate only — final pricing, freight, and lead time are confirmed via formal quote).
                </div>

                {error && (
                  <p className="rounded-xl bg-[#FDE8E8] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button secondary onClick={() => setPhase("intake")}>
                    ← Edit Prompt
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Submitting Brief..." : "Submit Sourcing Brief"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
