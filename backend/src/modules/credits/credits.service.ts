import mongoose from "mongoose";
import { AppError } from "../../common/errors/app-error.ts";
import { normalizeCurrency } from "../../common/utils/currency.ts";
import { logger } from "../../config/logger.ts";
import { getStripeClient } from "../../config/stripe.ts";
import { CompanyModel, CreditGrantModel } from "../../models/index.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { ensureStripeCustomerForCompany } from "../subscriptions/stripe-customer.service.ts";

export async function getBuyerCredits(actor: AuthenticatedUser) {
  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }

  const grants = await CreditGrantModel.find({ companyId: company._id })
    .sort({ createdAt: -1 })
    .lean();

  const activeBalanceMinor = grants
    .filter((g) => g.status === "ACTIVE" && (!g.expiresAt || g.expiresAt.getTime() > Date.now()))
    .reduce((sum, g) => sum + g.remainingAmountMinor, 0);

  let stripeCreditBalance: unknown = null;
  try {
    const stripeCustomer = await ensureStripeCustomerForCompany(company._id.toString());
    const stripe = getStripeClient();
    const summary = await stripe.billing.creditBalanceSummaries.retrieve({
      customer: stripeCustomer.stripeCustomerId,
      filter: { type: "applicability_scope", applicability_scope: { price_type: "metered" } },
    });
    stripeCreditBalance = summary.balances;
  } catch {
    stripeCreditBalance = null;
  }

  return {
    note: "Billing credits apply only to eligible metered usage and are not a withdrawable cash wallet.",
    activeBalanceMinor,
    stripeCreditBalance,
    grants,
  };
}

export async function grantCreditToCompany(
  actor: AuthenticatedUser,
  companyId: string,
  input: {
    amountMinor: number;
    currency: string;
    category: "promotional" | "paid";
    name: string;
    expiresAt?: Date;
  },
  requestId?: string,
) {
  const company = await CompanyModel.findById(companyId).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }

  const currency = normalizeCurrency(input.currency);
  const stripeCustomer = await ensureStripeCustomerForCompany(companyId);

  let stripeCreditGrantId: string | undefined;
  let stripeApplied = false;
  let fallbackReason: string | null = null;

  try {
    const stripe = getStripeClient();
    const grant = await stripe.billing.creditGrants.create({
      customer: stripeCustomer.stripeCustomerId,
      name: input.name,
      category: input.category,
      amount: {
        type: "monetary",
        monetary: {
          value: input.amountMinor,
          currency: currency.toLowerCase(),
        },
      },
      applicability_config: {
        scope: {
          price_type: "metered",
        },
      },
      expires_at: input.expiresAt ? Math.floor(input.expiresAt.getTime() / 1000) : undefined,
      metadata: {
        companyId,
        grantedByUserId: actor.userId,
      },
    });
    stripeCreditGrantId = grant.id;
    stripeApplied = true;
  } catch (error) {
    fallbackReason =
      error instanceof Error
        ? error.message
        : "Stripe Billing credit grant unavailable for this configuration";
    logger.warn(
      { error: fallbackReason, companyId },
      "Stripe creditGrant creation failed; recording local entitlement only",
    );
  }

  const created = await CreditGrantModel.create({
    companyId: company._id,
    stripeCreditGrantId,
    amountMinor: input.amountMinor,
    remainingAmountMinor: input.amountMinor,
    currency,
    category: input.category,
    name: input.name,
    effectiveAt: new Date(),
    expiresAt: input.expiresAt ?? null,
    status: "ACTIVE",
    stripeApplied,
    fallbackReason,
    grantedByUserId: new mongoose.Types.ObjectId(actor.userId),
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "CREDIT_GRANTED",
    entityType: "CreditGrant",
    entityId: created._id.toString(),
    metadata: {
      companyId,
      amountMinor: input.amountMinor,
      currency,
      stripeApplied,
      stripeCreditGrantId,
    },
    requestId,
  });

  return created.toObject();
}
