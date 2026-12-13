import { PlanCode } from "../common/constants/enums.ts";
import { connectDatabase, disconnectDatabase } from "../config/database.ts";
import { env } from "../config/env.ts";
import { logger } from "../config/logger.ts";
import { getStripeClient } from "../config/stripe.ts";
import { PlanConfigModel } from "../models/index.ts";
import { DEFAULT_PLANS, ensurePlanConfigs } from "./seed.ts";

/**
 * Creates/verifies Stripe Test Mode Products, recurring Prices, and Billing Meters
 * and stores the resulting IDs in PlanConfig.
 */
export async function setupStripeCatalog(): Promise<void> {
  const stripe = getStripeClient();
  await ensurePlanConfigs();

  const existingProducts = await stripe.products.list({ limit: 50, active: true });
  const existingPrices = await stripe.prices.list({ limit: 50, active: true });

  for (const plan of DEFAULT_PLANS) {
    let product = existingProducts.data.find(
      (p) => p.metadata?.globalcraft_plan_code === plan.code,
    );
    if (!product) {
      product = await stripe.products.create({
        name: `Artisan Atlas ${plan.name}`,
        description: `Monthly sourcing membership (${plan.sampleAllowance} samples, ${plan.revisionAllowance} revisions, ${plan.inspectionAllowance} inspections)`,
        metadata: { globalcraft_plan_code: plan.code },
      });
    }

    let price = existingPrices.data.find(
      (pr) =>
        pr.product === product.id &&
        pr.unit_amount === plan.monthlyAmountMinor &&
        pr.currency === plan.currency.toLowerCase() &&
        pr.recurring?.interval === "month",
    );

    if (!price) {
      price = await stripe.prices.create({
        product: product.id,
        unit_amount: plan.monthlyAmountMinor,
        currency: plan.currency.toLowerCase(),
        recurring: { interval: "month" },
        metadata: { globalcraft_plan_code: plan.code },
      });
    }

    await PlanConfigModel.findOneAndUpdate(
      { code: plan.code },
      {
        $set: {
          stripeProductId: product.id,
          stripePriceId: price.id,
        },
      },
    );

    logger.info(
      { planCode: plan.code, productId: product.id, priceId: price.id },
      "Synced Stripe plan product/price",
    );
  }

  // Ensure Billing Meters exist for usage-based overages
  const metersToEnsure = [
    {
      displayName: "Artisan Atlas Sample Request",
      eventName: env.STRIPE_METER_SAMPLE_EVENT,
      actionType: "sample_request",
    },
    {
      displayName: "Artisan Atlas Design Revision",
      eventName: env.STRIPE_METER_REVISION_EVENT,
      actionType: "design_revision",
    },
    {
      displayName: "Artisan Atlas Quality Inspection",
      eventName: env.STRIPE_METER_INSPECTION_EVENT,
      actionType: "quality_inspection",
    },
  ];

  const existingMeters = await stripe.billing.meters.list({ limit: 50 });
  for (const m of metersToEnsure) {
    const found = existingMeters.data.find(
      (em) => em.event_name === m.eventName && em.status === "active",
    );
    if (!found) {
      const created = await stripe.billing.meters.create({
        display_name: m.displayName,
        event_name: m.eventName,
        default_aggregation: { formula: "sum" },
      });
      logger.info(
        { meterId: created.id, eventName: created.event_name },
        "Created Stripe Billing Meter",
      );
    } else {
      logger.info(
        { meterId: found.id, eventName: found.event_name },
        "Found existing Stripe Billing Meter",
      );
    }
  }

  void PlanCode;
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  process.argv[1]!.replace(/\\/g, "/").endsWith("src/scripts/stripe-setup.ts");

if (isDirectRun) {
  connectDatabase()
    .then(() => setupStripeCatalog())
    .then(() => disconnectDatabase())
    .catch((err) => {
      logger.error({ err }, "Stripe setup failed");
      process.exit(1);
    });
}
