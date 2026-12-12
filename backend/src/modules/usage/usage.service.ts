import mongoose from "mongoose";
import { UsageActionType } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { env } from "../../config/env.ts";
import { logger } from "../../config/logger.ts";
import { getStripeClient } from "../../config/stripe.ts";
import {
  CompanyModel,
  PlanConfigModel,
  SubscriptionModel,
  UsageEventModel,
} from "../../models/index.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";

function getMeterEventName(actionType: UsageActionType): string {
  switch (actionType) {
    case UsageActionType.SAMPLE_REQUEST:
      return env.STRIPE_METER_SAMPLE_EVENT;
    case UsageActionType.DESIGN_REVISION:
      return env.STRIPE_METER_REVISION_EVENT;
    case UsageActionType.QUALITY_INSPECTION:
      return env.STRIPE_METER_INSPECTION_EVENT;
  }
}

function getAllowanceForAction(
  plan: {
    sampleAllowance: number;
    revisionAllowance: number;
    inspectionAllowance: number;
    overageSampleMinor: number;
    overageRevisionMinor: number;
    overageInspectionMinor: number;
  },
  actionType: UsageActionType,
): { allowance: number; overageMinor: number } {
  switch (actionType) {
    case UsageActionType.SAMPLE_REQUEST:
      return { allowance: plan.sampleAllowance, overageMinor: plan.overageSampleMinor };
    case UsageActionType.DESIGN_REVISION:
      return { allowance: plan.revisionAllowance, overageMinor: plan.overageRevisionMinor };
    case UsageActionType.QUALITY_INSPECTION:
      return {
        allowance: plan.inspectionAllowance,
        overageMinor: plan.overageInspectionMinor,
      };
  }
}

export async function getBuyerUsageSummary(actor: AuthenticatedUser) {
  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }

  const subscription = await SubscriptionModel.findOne({
    companyId: company._id,
    status: { $in: ["active", "trialing"] },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (!subscription) {
    return {
      hasActiveSubscription: false,
      period: null,
      allowances: {},
      events: [],
    };
  }

  const plan = await PlanConfigModel.findOne({ code: subscription.planCode }).lean();
  if (!plan) {
    throw AppError.notFound("PlanConfig");
  }

  const events = await UsageEventModel.find({
    companyId: company._id,
    subscriptionId: subscription._id,
    eventTimestamp: {
      $gte: subscription.currentPeriodStart,
      $lte: subscription.currentPeriodEnd,
    },
  })
    .sort({ eventTimestamp: -1 })
    .lean();

  const summary: Record<string, unknown> = {};
  for (const actionType of Object.values(UsageActionType)) {
    const { allowance, overageMinor } = getAllowanceForAction(plan, actionType);
    const matching = events.filter((e) => e.actionType === actionType);
    const usedTotal = matching.reduce((acc, e) => acc + e.quantity, 0);
    const billableTotal = matching.reduce((acc, e) => acc + e.billableQuantity, 0);
    summary[actionType] = {
      includedAllowance: allowance,
      usedTotal,
      remainingAllowance: Math.max(0, allowance - usedTotal),
      billableOverageUnits: billableTotal,
      estimatedOverageMinor: billableTotal * overageMinor,
      currency: plan.currency,
    };
  }

  return {
    hasActiveSubscription: true,
    planCode: plan.code,
    period: {
      start: subscription.currentPeriodStart,
      end: subscription.currentPeriodEnd,
    },
    allowances: summary,
    events,
  };
}

export async function recordUsageEvent(
  actor: AuthenticatedUser,
  input: {
    actionType: string;
    quantity: number;
    idempotencyKey: string;
    metadata: Record<string, unknown>;
  },
  requestId?: string,
) {
  const existing = await UsageEventModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) {
    return { event: existing, deduplicated: true };
  }

  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }

  const subscription = await SubscriptionModel.findOne({
    companyId: company._id,
    status: { $in: ["active", "trialing"] },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (!subscription) {
    throw AppError.unprocessable(
      "An active sourcing subscription is required to record usage actions",
    );
  }

  const plan = await PlanConfigModel.findOne({ code: subscription.planCode }).lean();
  if (!plan) {
    throw AppError.notFound("PlanConfig");
  }

  const actionType = input.actionType as UsageActionType;
  const { allowance, overageMinor } = getAllowanceForAction(plan, actionType);

  const priorEvents = await UsageEventModel.find({
    companyId: company._id,
    subscriptionId: subscription._id,
    actionType,
    eventTimestamp: {
      $gte: subscription.currentPeriodStart,
      $lte: subscription.currentPeriodEnd,
    },
  }).lean();

  const alreadyUsed = priorEvents.reduce((acc, e) => acc + e.quantity, 0);
  const remainingAllowance = Math.max(0, allowance - alreadyUsed);
  const includedInAllowance = Math.min(input.quantity, remainingAllowance);
  const billableQuantity = input.quantity - includedInAllowance;

  const meterEventName = getMeterEventName(actionType);
  let stripeMeterEventIdentifier: string | null = null;
  let status: "RECORDED" | "METERED" | "FAILED" = "RECORDED";
  let errorMessage: string | null = null;

  if (billableQuantity > 0) {
    try {
      const stripe = getStripeClient();
      const meterRes = await stripe.billing.meterEvents.create({
        event_name: meterEventName,
        identifier: input.idempotencyKey,
        payload: {
          stripe_customer_id: subscription.stripeCustomerId,
          value: String(billableQuantity),
        },
        timestamp: Math.floor(Date.now() / 1000),
      });
      stripeMeterEventIdentifier = meterRes.identifier ?? input.idempotencyKey;
      status = "METERED";
    } catch (error) {
      status = "FAILED";
      errorMessage =
        error instanceof Error ? error.message : "Failed to emit Stripe Billing meter event";
      logger.warn(
        { error: errorMessage, idempotencyKey: input.idempotencyKey },
        "Stripe meter event emission failed",
      );
    }
  }

  const created = await UsageEventModel.create({
    companyId: company._id,
    subscriptionId: subscription._id,
    actionType,
    quantity: input.quantity,
    eventTimestamp: new Date(),
    idempotencyKey: input.idempotencyKey,
    includedInAllowance,
    billableQuantity,
    stripeMeterEventName: billableQuantity > 0 ? meterEventName : null,
    stripeMeterEventIdentifier,
    unitOverageAmountMinor: overageMinor,
    currency: plan.currency,
    status,
    errorMessage,
    metadata: input.metadata,
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "USAGE_EVENT_RECORDED",
    entityType: "UsageEvent",
    entityId: created._id.toString(),
    metadata: {
      actionType,
      quantity: input.quantity,
      includedInAllowance,
      billableQuantity,
      status,
    },
    requestId,
  });

  return { event: created.toObject(), deduplicated: false };
}
