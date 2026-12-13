import { logger } from "../../config/logger.ts";
import { getStripeClient } from "../../config/stripe.ts";

let cachedCustomQuoteProductId: string | null = null;

async function ensureCustomQuoteProduct(): Promise<string> {
  if (cachedCustomQuoteProductId) {
    return cachedCustomQuoteProductId;
  }
  const stripe = getStripeClient();
  const existing = await stripe.products.list({ limit: 50, active: true });
  const found = existing.data.find(
    (p) => p.metadata?.globalcraft_role === "custom_quote_item",
  );
  if (found) {
    cachedCustomQuoteProductId = found.id;
    return found.id;
  }
  const created = await stripe.products.create({
    name: "Artisan Atlas Custom Sourcing Proposal Item",
    description: "Made-to-order artisan product or procurement fee",
    metadata: { globalcraft_role: "custom_quote_item" },
  });
  cachedCustomQuoteProductId = created.id;
  return created.id;
}

export interface StripeQuoteSyncResult {
  stripeQuoteId: string | null;
  stripeQuoteStatus: string | null;
  fallbackReason: string | null;
}

export async function createAndFinalizeStripeQuote(params: {
  stripeCustomerId: string;
  currency: string;
  expiresAt: Date;
  terms: string;
  quoteId: string;
  sourcingRequestId: string;
  buyerCompanyId: string;
  lineItems: Array<{ description: string; quantity: number; unitAmountMinor: number }>;
  shippingMinor: number;
  taxMinor: number;
}): Promise<StripeQuoteSyncResult> {
  try {
    const stripe = getStripeClient();
    const productId = await ensureCustomQuoteProduct();
    const currencyLower = params.currency.toLowerCase();

    const stripeLineItems = params.lineItems.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: currencyLower,
        product: productId,
        unit_amount: item.unitAmountMinor,
      },
    }));

    if (params.shippingMinor > 0) {
      stripeLineItems.push({
        quantity: 1,
        price_data: {
          currency: currencyLower,
          product: productId,
          unit_amount: params.shippingMinor,
        },
      });
    }

    if (params.taxMinor > 0) {
      stripeLineItems.push({
        quantity: 1,
        price_data: {
          currency: currencyLower,
          product: productId,
          unit_amount: params.taxMinor,
        },
      });
    }

    const expiresUnix = Math.max(
      Math.floor(params.expiresAt.getTime() / 1000),
      Math.floor(Date.now() / 1000) + 3600,
    );

    const draft = await stripe.quotes.create({
      customer: params.stripeCustomerId,
      line_items: stripeLineItems,
      expires_at: expiresUnix,
      description: `Artisan Atlas Quote ${params.quoteId}`,
      footer: params.terms.slice(0, 500),
      metadata: {
        quoteId: params.quoteId,
        sourcingRequestId: params.sourcingRequestId,
        buyerCompanyId: params.buyerCompanyId,
      },
    });

    const finalized = await stripe.quotes.finalizeQuote(draft.id);

    return {
      stripeQuoteId: finalized.id,
      stripeQuoteStatus: finalized.status,
      fallbackReason: null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Stripe Quotes error";
    logger.warn(
      { error: message, quoteId: params.quoteId },
      "Stripe Quotes API unavailable or rejected quote parameters; preserving platform quote as commercial record",
    );
    return {
      stripeQuoteId: null,
      stripeQuoteStatus: null,
      fallbackReason: `Stripe Quote fallback: ${message}`,
    };
  }
}

export async function acceptStripeQuoteIfPresent(stripeQuoteId: string | null): Promise<{
  verified: boolean;
  status: string | null;
  fallbackReason: string | null;
}> {
  if (!stripeQuoteId) {
    return {
      verified: true,
      status: null,
      fallbackReason: "Platform commercial quote accepted (no Stripe Quote attached)",
    };
  }
  const stripe = getStripeClient();
  const accepted = await stripe.quotes.accept(stripeQuoteId);
  return {
    verified: accepted.status === "accepted",
    status: accepted.status,
    fallbackReason: null,
  };
}

export async function cancelStripeQuoteIfPresent(stripeQuoteId: string | null): Promise<void> {
  if (!stripeQuoteId) return;
  try {
    const stripe = getStripeClient();
    await stripe.quotes.cancel(stripeQuoteId);
  } catch (error) {
    logger.warn({ error, stripeQuoteId }, "Failed to cancel Stripe Quote on decline");
  }
}
