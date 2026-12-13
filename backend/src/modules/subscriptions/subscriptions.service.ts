import mongoose from "mongoose";
import type Stripe from "stripe";
import { PlanCode, UserRole } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { env } from "../../config/env.ts";
import { getStripeClient } from "../../config/stripe.ts";
import {
  CompanyModel,
  PlanConfigModel,
  SubscriptionModel,
  SubscriptionScheduleModel,
} from "../../models/index.ts";
import { ensurePlanConfigs } from "../../scripts/seed.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { ensureStripeCustomerForCompany } from "./stripe-customer.service.ts";

export function extractSubscriptionPeriod(sub: Stripe.Subscription): {
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  priceId: string;
} {
  const firstItem = sub.items?.data?.[0];
  const startSec = firstItem?.current_period_start ?? Math.floor(Date.now() / 1000);
  const endSec =
    firstItem?.current_period_end ?? Math.floor(Date.now() / 1000) + 30 * 86400;
  const priceId =
    typeof firstItem?.price === "string"
      ? firstItem.price
      : (firstItem?.price?.id ?? "");
  return {
    currentPeriodStart: new Date(startSec * 1000),
    currentPeriodEnd: new Date(endSec * 1000),
    priceId,
  };
}

export async function ensureStripePriceForPlan(planCode: PlanCode) {
  await ensurePlanConfigs();
  const plan = await PlanConfigModel.findOne({ code: planCode, active: true });
  if (!plan) {
    throw AppError.notFound(`Plan ${planCode}`);
  }
  if (plan.stripePriceId) {
    return plan;
  }

  // Provision Stripe Product & Price on-the-fly in test/dev if not yet configured
  const stripe = getStripeClient();
  const product = await stripe.products.create({
    name: `Artisan Atlas ${plan.name}`,
    metadata: { globalcraft_plan_code: plan.code },
  });
  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: plan.monthlyAmountMinor,
    currency: plan.currency.toLowerCase(),
    recurring: { interval: "month" },
    metadata: { globalcraft_plan_code: plan.code },
  });

  plan.stripeProductId = product.id;
  plan.stripePriceId = price.id;
  await plan.save();
  return plan;
}

export async function listPlans() {
  await ensurePlanConfigs();
  return PlanConfigModel.find({ active: true }).sort({ monthlyAmountMinor: 1 }).lean();
}

export async function createSubscriptionCheckoutSession(
  actor: AuthenticatedUser,
  input: { planCode: string; successUrl?: string; cancelUrl?: string },
  requestId?: string,
) {
  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }

  const plan = await ensureStripePriceForPlan(input.planCode as PlanCode);
  const stripeCustomer = await ensureStripeCustomerForCompany(company._id.toString());
  const stripe = getStripeClient();

  const successUrl =
    input.successUrl ?? `${env.FRONTEND_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = input.cancelUrl ?? `${env.FRONTEND_URL}/billing/cancel`;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: stripeCustomer.stripeCustomerId,
    line_items: [
      {
        price: plan.stripePriceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      companyId: company._id.toString(),
      planCode: plan.code,
      flow: "membership_subscription",
    },
    subscription_data: {
      metadata: {
        companyId: company._id.toString(),
        planCode: plan.code,
      },
    },
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "SUBSCRIPTION_CHECKOUT_CREATED",
    entityType: "Company",
    entityId: company._id.toString(),
    metadata: { planCode: plan.code, stripeSessionId: session.id },
    requestId,
  });

  return {
    sessionId: session.id,
    url: session.url,
    planCode: plan.code,
  };
}

export async function syncSubscriptionFromStripe(stripeSub: Stripe.Subscription) {
  const stripeCustomerId =
    typeof stripeSub.customer === "string"
      ? stripeSub.customer
      : stripeSub.customer.id;
  const period = extractSubscriptionPeriod(stripeSub);

  const planByPrice = await PlanConfigModel.findOne({
    stripePriceId: period.priceId,
  }).lean();
  const metadataPlanCode = stripeSub.metadata?.planCode as PlanCode | undefined;
  const planCode = planByPrice?.code ?? metadataPlanCode ?? PlanCode.STARTER;

  let companyId = stripeSub.metadata?.companyId;
  if (!companyId) {
    const existing = await SubscriptionModel.findOne({
      stripeCustomerId,
    }).lean();
    companyId = existing?.companyId.toString();
  }

  if (!companyId) {
    const { StripeCustomerModel } = await import("../../models/index.ts");
    const sc = await StripeCustomerModel.findOne({ stripeCustomerId }).lean();
    companyId = sc?.companyId.toString();
  }

  if (!companyId) {
    throw AppError.badRequest(
      `Cannot map Stripe subscription ${stripeSub.id} to a local company`,
    );
  }

  const updated = await SubscriptionModel.findOneAndUpdate(
    { stripeSubscriptionId: stripeSub.id },
    {
      $set: {
        companyId: new mongoose.Types.ObjectId(companyId),
        stripeCustomerId,
        stripePriceId: period.priceId,
        planCode,
        status: stripeSub.status,
        currentPeriodStart: period.currentPeriodStart,
        currentPeriodEnd: period.currentPeriodEnd,
        cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
        canceledAt: stripeSub.canceled_at
          ? new Date(stripeSub.canceled_at * 1000)
          : null,
      },
    },
    { upsert: true, new: true },
  );

  return updated.toObject();
}

export async function getCurrentBuyerSubscription(actor: AuthenticatedUser) {
  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }

  const subscription = await SubscriptionModel.findOne({ companyId: company._id })
    .sort({ createdAt: -1 })
    .lean();

  if (!subscription) {
    return {
      subscription: null,
      plan: null,
      schedule: null,
    };
  }

  const [plan, schedule] = await Promise.all([
    PlanConfigModel.findOne({ code: subscription.planCode }).lean(),
    SubscriptionScheduleModel.findOne({
      subscriptionId: subscription._id,
      status: { $in: ["not_started", "active"] },
    })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  return {
    subscription,
    plan,
    schedule,
  };
}

export async function cancelBuyerSubscription(
  actor: AuthenticatedUser,
  immediate: boolean,
  requestId?: string,
) {
  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }

  const subscription = await SubscriptionModel.findOne({
    companyId: company._id,
    status: { $in: ["active", "trialing", "past_due", "incomplete"] },
  }).sort({ createdAt: -1 });

  if (!subscription) {
    throw AppError.notFound("Active subscription");
  }

  const stripe = getStripeClient();
  const updatedStripeSub = immediate
    ? await stripe.subscriptions.cancel(subscription.stripeSubscriptionId)
    : await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });

  const synced = await syncSubscriptionFromStripe(updatedStripeSub);

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: immediate ? "SUBSCRIPTION_CANCELED_IMMEDIATELY" : "SUBSCRIPTION_CANCEL_SCHEDULED",
    entityType: "Subscription",
    entityId: subscription._id.toString(),
    metadata: { stripeSubscriptionId: subscription.stripeSubscriptionId },
    requestId,
  });

  return synced;
}

export async function scheduleSubscriptionPlanChange(
  actor: AuthenticatedUser,
  input: { targetPlanCode: string; companyId?: string },
  requestId?: string,
) {
  let targetCompanyId: string;
  if (actor.role === UserRole.ADMIN && input.companyId) {
    targetCompanyId = input.companyId;
  } else {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!company) {
      throw AppError.notFound("Company");
    }
    targetCompanyId = company._id.toString();
  }

  const subscription = await SubscriptionModel.findOne({
    companyId: new mongoose.Types.ObjectId(targetCompanyId),
    status: { $in: ["active", "trialing"] },
  }).sort({ createdAt: -1 });

  if (!subscription) {
    throw AppError.notFound("Active subscription to schedule plan change");
  }

  const targetPlan = await ensureStripePriceForPlan(input.targetPlanCode as PlanCode);
  if (targetPlan.stripePriceId === subscription.stripePriceId) {
    throw AppError.badRequest("Target plan is already the active subscription plan");
  }

  const stripe = getStripeClient();
  const stripeSub = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);

  let scheduleId =
    typeof stripeSub.schedule === "string"
      ? stripeSub.schedule
      : stripeSub.schedule?.id;

  let schedule: Stripe.SubscriptionSchedule;
  if (scheduleId) {
    schedule = await stripe.subscriptionSchedules.retrieve(scheduleId);
  } else {
    schedule = await stripe.subscriptionSchedules.create({
      from_subscription: stripeSub.id,
    });
    scheduleId = schedule.id;
  }

  const currentPhase = schedule.phases[0];
  const currentStart =
    currentPhase?.start_date ?? Math.floor(subscription.currentPeriodStart.getTime() / 1000);
  const currentEnd =
    currentPhase?.end_date ?? Math.floor(subscription.currentPeriodEnd.getTime() / 1000);

  const updatedSchedule = await stripe.subscriptionSchedules.update(schedule.id, {
    end_behavior: "release",
    phases: [
      {
        start_date: currentStart,
        end_date: currentEnd,
        items: [{ price: subscription.stripePriceId, quantity: 1 }],
      },
      {
        start_date: currentEnd,
        items: [{ price: targetPlan.stripePriceId, quantity: 1 }],
        metadata: { planCode: targetPlan.code, companyId: targetCompanyId },
      },
    ],
  });

  const saved = await SubscriptionScheduleModel.findOneAndUpdate(
    { stripeScheduleId: updatedSchedule.id },
    {
      $set: {
        subscriptionId: subscription._id,
        companyId: new mongoose.Types.ObjectId(targetCompanyId),
        status: updatedSchedule.status,
        phasesSnapshot: updatedSchedule.phases.map((p) => ({
          startDate: new Date(p.start_date * 1000),
          endDate: p.end_date ? new Date(p.end_date * 1000) : null,
          items: p.items,
        })),
      },
    },
    { upsert: true, new: true },
  ).lean();

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "SUBSCRIPTION_CHANGE_SCHEDULED",
    entityType: "SubscriptionSchedule",
    entityId: saved._id.toString(),
    metadata: {
      stripeScheduleId: updatedSchedule.id,
      targetPlanCode: targetPlan.code,
    },
    requestId,
  });

  return saved;
}
