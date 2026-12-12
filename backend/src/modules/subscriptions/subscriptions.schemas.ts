import { z } from "zod";
import { PlanCode } from "../../common/constants/enums.ts";

export const createSubscriptionCheckoutSchema = z.object({
  planCode: z.enum(Object.values(PlanCode) as [string, ...string[]]),
  successUrl: z.url().optional(),
  cancelUrl: z.url().optional(),
});

export const cancelSubscriptionSchema = z.object({
  immediate: z.boolean().default(false),
});

export const schedulePlanChangeSchema = z.object({
  targetPlanCode: z.enum(Object.values(PlanCode) as [string, ...string[]]),
  effectiveAt: z.enum(["next_period_end"]).default("next_period_end"),
  companyId: z.string().optional(),
});
