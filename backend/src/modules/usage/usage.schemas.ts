import { z } from "zod";
import { UsageActionType } from "../../common/constants/enums.ts";

export const createUsageEventSchema = z.object({
  actionType: z.enum(Object.values(UsageActionType) as [string, ...string[]]),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
  idempotencyKey: z.string().min(8).max(120),
  metadata: z.record(z.string(), z.unknown()).default({}),
});
