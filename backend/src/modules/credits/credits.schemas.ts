import { z } from "zod";

export const grantCreditSchema = z.object({
  amountMinor: z.coerce.number().int().positive(),
  currency: z.string().length(3).toUpperCase().default("USD"),
  category: z.enum(["promotional", "paid"]).default("promotional"),
  name: z.string().min(2).max(120).trim(),
  expiresAt: z.coerce.date().optional(),
});
