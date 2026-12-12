import { z } from "zod";
import { paginationQuerySchema } from "../../common/pagination/pagination.ts";
import { objectIdSchema } from "../../common/utils/object-id.ts";

export const createSourcingRequestSchema = z.object({
  title: z.string().min(3).max(160).trim(),
  description: z.string().min(10).max(5000).trim(),
  productType: z.string().min(2).max(100).trim(),
  quantity: z.coerce.number().int().min(1),
  dimensions: z.string().max(300).trim().default(""),
  materialPreferences: z.string().max(400).trim().default(""),
  targetBudgetMinor: z.coerce.number().int().min(0),
  currency: z.string().length(3).toUpperCase().default("USD"),
  destinationCountry: z.string().length(2).toUpperCase(),
  files: z
    .array(
      z.object({
        url: z.url(),
        mimeType: z.string().min(3).max(120),
        originalName: z.string().min(1).max(240),
        sizeBytes: z.coerce.number().int().min(0).default(0),
      }),
    )
    .default([]),
});

export const assignArtisanSchema = z.object({
  artisanProfileId: objectIdSchema,
});

export const listSourcingRequestsQuerySchema = paginationQuerySchema.extend({
  status: z.string().optional(),
});
