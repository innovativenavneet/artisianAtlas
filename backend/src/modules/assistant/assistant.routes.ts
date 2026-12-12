import type { Request, Response } from "express";
import { Router } from "express";
import { z } from "zod";
import { VerificationStatus } from "../../common/constants/enums.ts";
import { validate } from "../../common/middleware/validate.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { env } from "../../config/env.ts";
import { logger } from "../../config/logger.ts";
import { ArtisanProfileModel, ProductModel } from "../../models/index.ts";

const chatRequestSchema = z.object({
  message: z.string().min(2).max(2000).trim(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      }),
    )
    .max(12)
    .default([]),
});

export const assistantRouter = Router();

assistantRouter.post(
  "/chat",
  validate({ body: chatRequestSchema }),
  async (req: Request, res: Response) => {
    const { message, history } = req.body as z.infer<typeof chatRequestSchema>;

    const [products, artisans] = await Promise.all([
      ProductModel.find({ active: true })
        .populate("artisanProfileId", "businessName location leadTimeDays verificationStatus")
        .sort({ createdAt: -1 })
        .limit(24)
        .lean(),
      ArtisanProfileModel.find({ verificationStatus: VerificationStatus.VERIFIED })
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
    ]);

    const tokens = message
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3);

    const scoredProducts = products
      .map((p) => {
        const hay = `${p.name} ${p.category} ${p.description} ${(p.materials ?? []).join(" ")}`.toLowerCase();
        const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score);

    const recommendedProducts = scoredProducts
      .slice(0, 4)
      .map((x) => {
        const art = x.product.artisanProfileId as unknown as
          | { _id: unknown; businessName?: string; location?: string; leadTimeDays?: number }
          | undefined;
        return {
          ...x.product,
          artisanProfileId: art && typeof art === "object" && "_id" in art ? art._id : x.product.artisanProfileId,
          artisan: art && typeof art === "object" && "businessName" in art ? art : undefined,
        };
      });

    const recommendedArtisans = artisans.slice(0, 3);

    let reply = "";
    let usedLlm = false;

    if (env.OPENROUTER_KEY) {
      try {
        const catalogSummary = recommendedProducts
          .map(
            (p) =>
              `- ${p.name} (${p.category}): $${(p.baseAmountMinor / 100).toFixed(0)} ${p.currency}, MOQ ${p.minOrderQuantity}, workshop: ${p.artisan?.businessName ?? "Verified Partner"} (${p.artisan?.location ?? "India"})`,
          )
          .join("\n");

        const artisanSummary = recommendedArtisans
          .map(
            (a) =>
              `- ${a.businessName} (${a.location}) — specialties: ${a.craftSpecialties.join(", ")}, lead time ~${a.leadTimeDays} days`,
          )
          .join("\n");

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.OPENROUTER_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": env.FRONTEND_URL,
            "X-Title": "GlobalCraft TradeDesk",
          },
          body: JSON.stringify({
            model: "google/gemini-2.0-flash-001",
            temperature: 0.4,
            max_tokens: 350,
            messages: [
              {
                role: "system",
                content:
                  "You are TradeDesk AI, a concise, helpful B2B sourcing specialist for GlobalCraft TradeDesk connecting international hospitality and design buyers with verified Indian workshops. Never invent authoritative final quotes—state clearly that formal quotes are issued by TradeDesk operations after workshop review. Reference only the catalog products and workshops provided below when making recommendations.\n\nCatalog matches:\n" +
                  catalogSummary +
                  "\n\nVerified workshops:\n" +
                  artisanSummary,
              },
              ...history.map((h) => ({ role: h.role, content: h.content })),
              { role: "user", content: message },
            ],
          }),
          signal: AbortSignal.timeout(8000),
        });

        if (response.ok) {
          const data = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) {
            reply = content;
            usedLlm = true;
          }
        }
      } catch (err) {
        logger.warn({ err }, "OpenRouter assistant call fell back to catalog matcher");
      }
    }

    if (!reply) {
      const topProduct = recommendedProducts[0];
      const topArtisan = recommendedArtisans[0];
      if (topProduct) {
        reply = `I found ${recommendedProducts.length} strong matches in our verified Indian catalog. ${topProduct.name} (${topProduct.category}) starts at $${(topProduct.baseAmountMinor / 100).toFixed(0)} per piece with an MOQ of ${topProduct.minOrderQuantity}, crafted by ${topProduct.artisan?.businessName ?? topArtisan?.businessName ?? "our verified partner"} in ${topProduct.artisan?.location ?? "India"}. Note that indicative catalog pricing excludes custom sizing and export freight—submit a sourcing brief to receive a formal approved quote.`;
      } else {
        reply =
          "Our verified Indian workshops handle custom furniture, handloom textiles, ceramics, lighting, and metalwork for hospitality and retail projects. Submit a custom sourcing brief with your dimensions, target budget, and destination country so our trade desk can assign a workshop and prepare an itemized quote.";
      }
    }

    sendSuccess(res, {
      reply,
      usedLlm,
      recommendedProducts,
      recommendedArtisans,
      suggestedBrief: {
        title: message.slice(0, 90),
        productType: recommendedProducts[0]?.category ?? "Furniture",
        description: message,
      },
    });
  },
);
