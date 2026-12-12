import { z } from "zod";
import { UserRole } from "../../common/constants/enums.ts";

export const registerSchema = z
  .object({
    email: z.email().toLowerCase().trim(),
    password: z.string().min(8).max(128),
    name: z.string().min(2).max(120).trim(),
    role: z.enum([UserRole.BUYER, UserRole.ARTISAN]),
    companyName: z.string().min(2).max(160).trim().optional(),
    country: z.string().length(2).toUpperCase().optional(),
    businessName: z.string().min(2).max(160).trim().optional(),
    location: z.string().min(2).max(160).trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === UserRole.BUYER && !data.companyName) {
      ctx.addIssue({
        code: "custom",
        path: ["companyName"],
        message: "companyName is required when registering as BUYER",
      });
    }
    if (data.role === UserRole.ARTISAN && !data.businessName) {
      ctx.addIssue({
        code: "custom",
        path: ["businessName"],
        message: "businessName is required when registering as ARTISAN",
      });
    }
  });

export const loginSchema = z.object({
  email: z.email().toLowerCase().trim(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(20).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
