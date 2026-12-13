import type { Request, Response } from "express";
import { Router } from "express";
import { z } from "zod";
import { PlanCode, UserRole } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import {
  buildPaginationMeta,
  paginationQuerySchema,
} from "../../common/pagination/pagination.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { getStripeClient, isStripeTestMode } from "../../config/stripe.ts";
import {
  ArtisanProfileModel,
  AuditLogModel,
  CompanyModel,
  OrderModel,
  QuoteModel,
  SourcingRequestModel,
} from "../../models/index.ts";
import { OrderStatus, VerificationStatus } from "../../common/constants/enums.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { grantCreditSchema } from "../credits/credits.schemas.ts";
import { grantCreditToCompany } from "../credits/credits.service.ts";
import { ensureStripePriceForPlan } from "../subscriptions/subscriptions.service.ts";

const createTestClockSchema = z.object({
  name: z.string().min(2).max(120).default("Artisan Atlas Demo Clock"),
  frozenTimeUnix: z.coerce.number().int().positive().optional(),
  planCode: z.enum(Object.values(PlanCode) as [string, ...string[]]).default(PlanCode.STUDIO),
  customerEmail: z.email().default("testclock-demo@globalcraft.test"),
});

const testClockIdParamSchema = z.object({
  id: z.string().startsWith("clock_"),
});

const advanceTestClockSchema = z.object({
  advanceDays: z.coerce.number().int().min(1).max(365).optional(),
  frozenTimeUnix: z.coerce.number().int().positive().optional(),
});

async function waitForClockReady(clockId: string) {
  const stripe = getStripeClient();
  for (let i = 0; i < 15; i++) {
    const clock = await stripe.testHelpers.testClocks.retrieve(clockId);
    if (clock.status === "ready") {
      return clock;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return stripe.testHelpers.testClocks.retrieve(clockId);
}

export const adminRouter = Router();

adminRouter.use(authenticate, requireRole(UserRole.ADMIN));

adminRouter.get("/overview", async (_req: Request, res: Response) => {
  const [
    totalBuyers,
    verifiedArtisans,
    totalArtisans,
    openRequests,
    pendingQuotes,
    acceptedQuotes,
    orders,
    recentOrders,
  ] = await Promise.all([
    CompanyModel.countDocuments(),
    ArtisanProfileModel.countDocuments({ verificationStatus: VerificationStatus.VERIFIED }),
    ArtisanProfileModel.countDocuments(),
    SourcingRequestModel.countDocuments({ status: { $in: ["OPEN", "ASSIGNED"] } }),
    QuoteModel.countDocuments({ status: "PENDING" }),
    QuoteModel.countDocuments({ status: "ACCEPTED" }),
    OrderModel.find().select("totalMinor amountPaidMinor status currency").lean(),
    OrderModel.find()
      .populate("buyerCompanyId", "name country")
      .populate("artisanProfileId", "businessName location")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const gmvMinor = orders.reduce((acc, o) => acc + (o.totalMinor ?? 0), 0);
  const collectedMinor = orders.reduce((acc, o) => acc + (o.amountPaidMinor ?? 0), 0);
  const disputedOrders = orders.filter((o) => o.status === OrderStatus.DISPUTED).length;
  const totalQuotes = pendingQuotes + acceptedQuotes;
  const quoteConversionPct = totalQuotes > 0 ? Math.round((acceptedQuotes / totalQuotes) * 100) : 0;

  sendSuccess(res, {
    gmvMinor,
    collectedMinor,
    totalBuyers,
    verifiedArtisans,
    totalArtisans,
    openRequests,
    totalOrders: orders.length,
    disputedOrders,
    quoteConversionPct,
    recentOrders,
  });
});

adminRouter.get(
  "/companies",
  validate({ query: paginationQuerySchema }),
  async (req: Request, res: Response) => {
    const { page, limit } = (req.validatedQuery ?? { page: 1, limit: 20 }) as {
      page: number;
      limit: number;
    };
    const [items, total] = await Promise.all([
      CompanyModel.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CompanyModel.countDocuments(),
    ]);
    sendSuccess(res, items, { ...buildPaginationMeta(page, limit, total) });
  },
);

adminRouter.post(
  "/companies/:id/credits",
  validate({ params: idParamSchema, body: grantCreditSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const grant = await grantCreditToCompany(req.user!, id, req.body, String(req.id));
    sendSuccess(res, grant, {}, 201);
  },
);

adminRouter.post(
  "/test-clocks",
  validate({ body: createTestClockSchema }),
  async (req: Request, res: Response) => {
    if (!isStripeTestMode()) {
      throw AppError.forbidden("Test Clocks are only permitted in Stripe test mode");
    }
    const stripe = getStripeClient();
    const frozenTime = req.body.frozenTimeUnix ?? Math.floor(Date.now() / 1000);
    const clock = await stripe.testHelpers.testClocks.create({
      frozen_time: frozenTime,
      name: req.body.name,
    });

    const plan = await ensureStripePriceForPlan(req.body.planCode as PlanCode);

    const customer = await stripe.customers.create({
      email: req.body.customerEmail,
      name: `TestClock Customer (${req.body.name})`,
      test_clock: clock.id,
      payment_method: "pm_card_visa",
      invoice_settings: { default_payment_method: "pm_card_visa" },
    });

    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: plan.stripePriceId }],
    });

    await recordAuditLog({
      actorUserId: req.user!.userId,
      actorRole: req.user!.role,
      action: "TEST_CLOCK_CREATED",
      entityType: "StripeTestClock",
      entityId: clock.id,
      metadata: { customerId: customer.id, subscriptionId: subscription.id },
      requestId: String(req.id),
    });

    sendSuccess(
      res,
      {
        testClock: clock,
        customerId: customer.id,
        subscription: {
          id: subscription.id,
          status: subscription.status,
          planCode: plan.code,
        },
      },
      {},
      201,
    );
  },
);

adminRouter.post(
  "/test-clocks/:id/advance",
  validate({ params: testClockIdParamSchema, body: advanceTestClockSchema }),
  async (req: Request, res: Response) => {
    if (!isStripeTestMode()) {
      throw AppError.forbidden("Test Clocks are only permitted in Stripe test mode");
    }
    const { id } = req.validatedParams as { id: string };
    const stripe = getStripeClient();

    const currentClock = await stripe.testHelpers.testClocks.retrieve(id);
    const targetTime =
      req.body.frozenTimeUnix ??
      currentClock.frozen_time + (req.body.advanceDays ?? 31) * 86400;

    await stripe.testHelpers.testClocks.advance(id, {
      frozen_time: targetTime,
    });
    const readyClock = await waitForClockReady(id);

    const customers = await stripe.customers.list({ test_clock: id, limit: 10 });
    const customerReports = [];

    for (const cust of customers.data) {
      const [subs, invoices] = await Promise.all([
        stripe.subscriptions.list({ customer: cust.id, limit: 10 }),
        stripe.invoices.list({ customer: cust.id, limit: 10 }),
      ]);
      customerReports.push({
        customerId: cust.id,
        subscriptions: subs.data.map((s) => ({
          id: s.id,
          status: s.status,
        })),
        invoices: invoices.data.map((inv) => ({
          id: inv.id,
          status: inv.status,
          amountDue: inv.amount_due,
          amountPaid: inv.amount_paid,
          currency: inv.currency,
        })),
      });
    }

    sendSuccess(res, {
      testClock: readyClock,
      customers: customerReports,
    });
  },
);

adminRouter.get(
  "/audit-logs",
  validate({ query: paginationQuerySchema }),
  async (req: Request, res: Response) => {
    const { page, limit } = (req.validatedQuery ?? { page: 1, limit: 20 }) as {
      page: number;
      limit: number;
    };
    const [items, total] = await Promise.all([
      AuditLogModel.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AuditLogModel.countDocuments(),
    ]);
    sendSuccess(res, items, { ...buildPaginationMeta(page, limit, total) });
  },
);
