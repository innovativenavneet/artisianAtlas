import { z } from "zod";
import { paginationQuerySchema } from "../../common/pagination/pagination.ts";
import { objectIdSchema } from "../../common/utils/object-id.ts";

export const listProductsQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().optional(),
  search: z.string().trim().optional(),
  artisanProfileId: objectIdSchema.optional(),
  includeInactive: z.coerce.boolean().optional(),
});

export const createProductSchema = z.object({
  artisanProfileId: objectIdSchema.optional(),
  category: z.string().min(2).max(80).trim(),
  name: z.string().min(2).max(160).trim(),
  description: z.string().min(10).max(4000).trim(),
  baseAmountMinor: z.coerce.number().int().positive(),
  currency: z.string().length(3).toUpperCase().default("USD"),
  minOrderQuantity: z.coerce.number().int().min(1).default(1),
  customizable: z.boolean().default(true),
  materials: z.array(z.string().min(1).max(80)).default([]),
  images: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .refine(
            (val) =>
              val.startsWith("/assets/") ||
              val.startsWith("/uploads/") ||
              /^https?:\/\/.+/.test(val),
            "Image URL must be an http(s) URL or a local /assets or /uploads path",
          ),
        sortOrder: z.coerce.number().int().min(0).default(0),
        altText: z.string().max(200).default(""),
      }),
    )
    .default([]),
});

export const updateProductSchema = createProductSchema
  .omit({ artisanProfileId: true })
  .partial()
  .extend({ active: z.boolean().optional() });
