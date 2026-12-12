import { z } from "zod";
import { InvoiceType } from "../../common/constants/enums.ts";
import { objectIdSchema } from "../../common/utils/object-id.ts";

export const depositCheckoutSchema = z.object({
  successUrl: z.url().optional(),
  cancelUrl: z.url().optional(),
});

export const createOrderInvoiceSchema = z.object({
  invoiceType: z
    .enum([InvoiceType.MILESTONE, InvoiceType.FINAL])
    .default(InvoiceType.FINAL),
  milestoneId: objectIdSchema.optional(),
  amountMinor: z.coerce.number().int().positive().optional(),
  description: z.string().min(3).max(300).optional(),
  daysUntilDue: z.coerce.number().int().min(1).max(90).default(14),
  idempotencyKey: z.string().min(6).max(120).optional(),
});
