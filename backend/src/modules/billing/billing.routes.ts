import type { Request, Response } from "express";
import { Router } from "express";
import { UserRole } from "../../common/constants/enums.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { getBuyerCredits } from "../credits/credits.service.ts";
import {
  cancelSubscriptionSchema,
  createSubscriptionCheckoutSchema,
  schedulePlanChangeSchema,
} from "../subscriptions/subscriptions.schemas.ts";
import {
  cancelBuyerSubscription,
  createSubscriptionCheckoutSession,
  getCurrentBuyerSubscription,
  listPlans,
  scheduleSubscriptionPlanChange,
} from "../subscriptions/subscriptions.service.ts";
import { createUsageEventSchema } from "../usage/usage.schemas.ts";
import { getBuyerUsageSummary, recordUsageEvent } from "../usage/usage.service.ts";

export const billingRouter = Router();

billingRouter.get("/plans", async (_req: Request, res: Response) => {
  const plans = await listPlans();
  sendSuccess(res, plans);
});

billingRouter.post(
  "/checkout-session",
  authenticate,
  requireRole(UserRole.BUYER),
  validate({ body: createSubscriptionCheckoutSchema }),
  async (req: Request, res: Response) => {
    const result = await createSubscriptionCheckoutSession(req.user!, req.body, String(req.id));
    sendSuccess(res, result, {}, 201);
  },
);

billingRouter.get(
  "/subscription",
  authenticate,
  requireRole(UserRole.BUYER),
  async (req: Request, res: Response) => {
    const data = await getCurrentBuyerSubscription(req.user!);
    sendSuccess(res, data);
  },
);

billingRouter.post(
  "/subscription/cancel",
  authenticate,
  requireRole(UserRole.BUYER),
  validate({ body: cancelSubscriptionSchema }),
  async (req: Request, res: Response) => {
    const updated = await cancelBuyerSubscription(
      req.user!,
      Boolean(req.body.immediate),
      String(req.id),
    );
    sendSuccess(res, updated);
  },
);

billingRouter.post(
  "/subscription/schedule-change",
  authenticate,
  requireRole(UserRole.BUYER, UserRole.ADMIN),
  validate({ body: schedulePlanChangeSchema }),
  async (req: Request, res: Response) => {
    const schedule = await scheduleSubscriptionPlanChange(req.user!, req.body, String(req.id));
    sendSuccess(res, schedule, {}, 201);
  },
);

billingRouter.get(
  "/usage",
  authenticate,
  requireRole(UserRole.BUYER),
  async (req: Request, res: Response) => {
    const summary = await getBuyerUsageSummary(req.user!);
    sendSuccess(res, summary);
  },
);

billingRouter.post(
  "/usage-events",
  authenticate,
  requireRole(UserRole.BUYER, UserRole.ADMIN),
  validate({ body: createUsageEventSchema }),
  async (req: Request, res: Response) => {
    const result = await recordUsageEvent(req.user!, req.body, String(req.id));
    sendSuccess(res, result.event, { deduplicated: result.deduplicated }, result.deduplicated ? 200 : 201);
  },
);

billingRouter.get(
  "/credits",
  authenticate,
  requireRole(UserRole.BUYER),
  async (req: Request, res: Response) => {
    const data = await getBuyerCredits(req.user!);
    sendSuccess(res, data);
  },
);
