import { z } from "zod";
import { paginationQuerySchema } from "../../common/pagination/pagination.ts";
import { objectIdSchema } from "../../common/utils/object-id.ts";

export const listQuotesQuerySchema = paginationQuerySchema.extend({
  sourcingRequestId: objectIdSchema.optional(),
  status: z.string().trim().optional(),
});

export const quoteLineItemInputSchema = z.object({
  productId: objectIdSchema.optional(),
  description: z.string().min(2).max(300).trim(),
  quantity: z.coerce.number().int().min(1),
  unitAmountMinor: z.coerce.number().int().min(1),
  customizationSnapshot: z.record(z.string(), z.unknown()).optional(),
});

export const createQuoteSchema = z.object({
  currency: z.string().length(3).toUpperCase().default("USD"),
  shippingMinor: z.coerce.number().int().min(0).default(0),
  taxMinor: z.coerce.number().int().min(0).default(0),
  dutiesIncluded: z.boolean().default(false),
  depositPercent: z.coerce.number().int().min(1).max(100).default(30),
  expiresAt: z.coerce.date(),
  terms: z
    .string()
    .max(2000)
    .default("Ex-Works / FOB India; customs duties borne by importer."),
  lineItems: z.array(quoteLineItemInputSchema).min(1),
});

export const declineQuoteSchema = z.object({
  reason: z.string().max(500).optional(),
});

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
