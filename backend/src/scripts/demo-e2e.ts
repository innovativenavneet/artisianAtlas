import {
  OrderStatus,
  PaymentType,
  PlanCode,
  UsageActionType,
} from "../common/constants/enums.ts";
import { connectDatabase, disconnectDatabase } from "../config/database.ts";
import { env } from "../config/env.ts";
import { logger } from "../config/logger.ts";
import { getStripeClient } from "../config/stripe.ts";
import {
  ArtisanProfileModel,
  CompanyModel,
  PlanConfigModel,
  UserModel,
} from "../models/index.ts";
import { createOrderInvoice } from "../modules/invoices/invoices.service.ts";
import {
  acceptOrderFulfilment,
  addOrderMilestone,
  transitionOrderStatus,
} from "../modules/orders/orders.service.ts";
import { createDepositCheckoutSession, markDepositPaymentSucceeded } from "../modules/payments/payments.service.ts";
import { acceptQuote, createQuoteForRequest, submitQuoteToBuyer } from "../modules/quotes/quotes.service.ts";
import { assignArtisanToRequest, createSourcingRequest } from "../modules/sourcing-requests/sourcing-requests.service.ts";
import { ensureStripeCustomerForCompany } from "../modules/subscriptions/stripe-customer.service.ts";
import { ensureStripePriceForPlan, scheduleSubscriptionPlanChange, syncSubscriptionFromStripe } from "../modules/subscriptions/subscriptions.service.ts";
import { recordUsageEvent } from "../modules/usage/usage.service.ts";
import { seedDatabase } from "./seed.ts";
import { setupStripeCatalog } from "./stripe-setup.ts";

/**
 * End-to-end verification walkthrough using real Stripe Test Mode APIs:
 * 1. Seeds demo admin, artisan, buyer company, and products.
 * 2. Provisions Stripe Products, Prices, and Billing Meters.
 * 3. Creates a Test Clock + Stripe Customer + active Studio subscription.
 * 4. Schedules a plan change (Studio -> Trade) via Stripe Subscription Schedules.
 * 5. Records usage events inside allowance and past allowance (emitting Stripe Billing Meter Event).
 * 6. Creates sourcing request -> assigns artisan -> creates/submits Stripe Quote -> accepts quote -> immutable Order.
 * 7. Creates Deposit Checkout Session -> confirms deposit -> production milestone -> final Stripe Invoice.
 */
async function runDemo() {
  await connectDatabase();
  await seedDatabase();
  await setupStripeCatalog();

  const stripe = getStripeClient();
  const adminUser = await UserModel.findOne({ email: "admin@globalcraft.test" }).lean();
  const buyerUser = await UserModel.findOne({ email: "buyer@londonhotel.test" }).lean();
  const artisanUser = await UserModel.findOne({ email: "artisan@jaipurcraft.test" }).lean();
  if (!adminUser || !buyerUser || !artisanUser) {
    throw new Error("Seeded users missing");
  }

  const company = await CompanyModel.findOne({ ownerUserId: buyerUser._id }).lean();
  const artisan = await ArtisanProfileModel.findOne({ userId: artisanUser._id }).lean();
  if (!company || !artisan) {
    throw new Error("Seeded company or artisan missing");
  }

  const buyerActor = {
    userId: buyerUser._id.toString(),
    email: buyerUser.email,
    role: "BUYER" as const,
    companyId: company._id.toString(),
  };
  const adminActor = {
    userId: adminUser._id.toString(),
    email: adminUser.email,
    role: "ADMIN" as const,
  };
  const artisanActor = {
    userId: artisanUser._id.toString(),
    email: artisanUser.email,
    role: "ARTISAN" as const,
    artisanProfileId: artisan._id.toString(),
  };

  // Ensure Stripe Customer & Studio subscription for demo
  const sc = await ensureStripeCustomerForCompany(company._id.toString());
  const studioPlan = await ensureStripePriceForPlan(PlanCode.STUDIO);

  await stripe.paymentMethods
    .attach("pm_card_visa", { customer: sc.stripeCustomerId })
    .catch(() => undefined);
  await stripe.customers.update(sc.stripeCustomerId, {
    invoice_settings: { default_payment_method: "pm_card_visa" },
  });

  const sub = await stripe.subscriptions.create({
    customer: sc.stripeCustomerId,
    items: [{ price: studioPlan.stripePriceId }],
    metadata: { companyId: company._id.toString(), planCode: PlanCode.STUDIO },
  });
  await syncSubscriptionFromStripe(sub);
  logger.info({ subscriptionId: sub.id, status: sub.status }, "1. Created Stripe Subscription");

  const schedule = await scheduleSubscriptionPlanChange(buyerActor, {
    targetPlanCode: PlanCode.TRADE,
  });
  logger.info({ stripeScheduleId: schedule.stripeScheduleId }, "2. Scheduled upgrade to TRADE");

  // Usage: Studio includes 1 inspection; requesting 2 emits 1 metered overage event!
  const usageRes = await recordUsageEvent(buyerActor, {
    actionType: UsageActionType.QUALITY_INSPECTION,
    quantity: 2,
    idempotencyKey: `demo_insp_${Date.now()}`,
    metadata: { note: "Pre-shipment factory QC + moisture check" },
  });
  logger.info(
    {
      included: usageRes.event.includedInAllowance,
      billable: usageRes.event.billableQuantity,
      stripeMeterId: usageRes.event.stripeMeterEventIdentifier,
    },
    "3. Recorded UsageEvent & emitted Stripe Billing Meter Event",
  );

  // Sourcing request -> Quote -> Order
  const sreq = await createSourcingRequest(buyerActor, {
    title: "12 Custom Rosewood Dining Tables for Kensington Suite",
    description: "Solid Sheesham wood with brushed brass inlay, matte export lacquer.",
    productType: "Dining Table",
    quantity: 12,
    dimensions: "240cm x 100cm x 76cm",
    materialPreferences: "Kiln-dried Sheesham + Brass",
    targetBudgetMinor: 2500000,
    currency: "USD",
    destinationCountry: "GB",
    files: [],
  });
  await assignArtisanToRequest(adminActor, sreq._id.toString(), artisan._id.toString());

  const draftQuote = await createQuoteForRequest(adminActor, sreq._id.toString(), {
    currency: "USD",
    shippingMinor: 180000,
    taxMinor: 0,
    dutiesIncluded: false,
    depositPercent: 30,
    expiresAt: new Date(Date.now() + 14 * 86400 * 1000),
    terms: "FOB Mundra Port, India. Import VAT & UK duties payable by buyer.",
    lineItems: [
      {
        description: "Custom Sheesham & Brass Dining Table (240cm)",
        quantity: 12,
        unitAmountMinor: 185000,
      },
    ],
  });

  const submittedQuote = await submitQuoteToBuyer(adminActor, draftQuote._id.toString());
  logger.info(
    {
      quoteId: submittedQuote._id.toString(),
      stripeQuoteId: submittedQuote.stripeQuoteId,
      fallback: submittedQuote.stripeSyncFallbackReason,
    },
    "4. Submitted Quote",
  );

  const accepted = await acceptQuote(buyerActor, submittedQuote._id.toString());
  const orderId = accepted.order._id.toString();
  logger.info(
    { orderNumber: accepted.order.orderNumber, totalMinor: accepted.order.totalMinor },
    "5. Accepted Quote -> Immutable Order Created",
  );

  const deposit = await createDepositCheckoutSession(buyerActor, orderId, {});
  logger.info(
    { checkoutUrl: deposit.url, depositMinor: deposit.amountMinor },
    "6. Created Stripe Deposit Checkout Session",
  );

  // Simulate verified webhook settlement for CLI demo
  await markDepositPaymentSucceeded({
    orderId,
    paymentId: deposit.paymentId,
    stripeCheckoutSessionId: deposit.sessionId,
  });

  await acceptOrderFulfilment(artisanActor, orderId);
  await addOrderMilestone(artisanActor, orderId, {
    title: "Timber Seasoning & Joinery Complete",
    description: "All 12 tabletops planed and brass-inlaid.",
    sequenceOrder: 1,
    amountMinor: 0,
  });
  await transitionOrderStatus(adminActor, orderId, OrderStatus.QUALITY_CHECK, "QC passed");

  const finalInvoice = await createOrderInvoice(adminActor, orderId, {
    invoiceType: "FINAL",
    daysUntilDue: 14,
  });
  logger.info(
    {
      stripeInvoiceId: finalInvoice.invoice.stripeInvoiceId,
      hostedInvoiceUrl: finalInvoice.invoice.hostedInvoiceUrl,
      amountMinor: finalInvoice.invoice.amountMinor,
    },
    "7. Created Final Stripe Invoice",
  );

  void PaymentType;
  void PlanConfigModel;
  void env;
  await disconnectDatabase();
}

runDemo().catch((err) => {
  logger.error({ err }, "Demo E2E failed");
  process.exit(1);
});
