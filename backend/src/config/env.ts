import { config } from "dotenv";
import path from "node:path";
import { z } from "zod";

config({ path: path.resolve(process.cwd(), ".env") });
config({ path: path.resolve(process.cwd(), "../.env") });

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const vercelOrigin = vercelHost ? `https://${vercelHost}` : undefined;

const rawEnv = {
  ...process.env,
  API_BASE_URL: process.env.API_BASE_URL || vercelOrigin,
  FRONTEND_URL: process.env.FRONTEND_URL || vercelOrigin,
  MONGODB_URI: process.env.MONGODB_URI || process.env.MONGODB_KEY || process.env.DATABASE_URL,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || process.env.STRIPE_KEY,
  OPENROUTER_KEY: process.env.OPENROUTER_KEY || process.env.OPENAI_API_KEY,
};

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  API_BASE_URL: z.url().default("http://localhost:5000"),
  FRONTEND_URL: z.url().default("http://localhost:5173"),
  CORS_ORIGINS: z.string().optional(),

  MONGODB_URI: z.string().min(1, "MONGODB_URI (or MONGODB_KEY) is required"),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters")
    .default("development-access-secret-change-me-in-production"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must be at least 32 characters")
    .default("development-refresh-secret-change-me-in-production"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL: z.string().default("7d"),

  STRIPE_SECRET_KEY: z.string().min(1, "STRIPE_SECRET_KEY (or STRIPE_KEY) is required"),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  STRIPE_API_VERSION: z.string().default("2026-11-18.endive"),
  STRIPE_PRICE_STARTER: z.string().default(""),
  STRIPE_PRICE_STUDIO: z.string().default(""),
  STRIPE_PRICE_TRADE: z.string().default(""),
  STRIPE_METER_SAMPLE_EVENT: z.string().default("globalcraft_sample_request"),
  STRIPE_METER_REVISION_EVENT: z.string().default("globalcraft_design_revision"),
  STRIPE_METER_INSPECTION_EVENT: z.string().default("globalcraft_quality_inspection"),

  DEFAULT_DEPOSIT_PERCENT: z.coerce.number().int().min(1).max(100).default(30),

  CLOUDINARY_CLOUD_NAME: z.string().default(""),
  CLOUDINARY_API_KEY: z.string().default(""),
  CLOUDINARY_API_SECRET: z.string().default(""),

  RESEND_API_KEY: z.string().default(""),
  EMAIL_FROM: z.string().default("noreply@globalcraft.local"),

  OPENROUTER_KEY: z.string().default(""),
});

const parsed = envSchema.safeParse(rawEnv);

export let envConfigError: string | null = null;

if (!parsed.success) {
  const pretty = z.prettifyError(parsed.error);
  if (process.env.VERCEL) {
    envConfigError = `Invalid environment configuration on Vercel: ${pretty}`;
  } else {
    throw new Error(`Invalid environment configuration: ${pretty}`);
  }
}

export const env = parsed.success
  ? parsed.data
  : {
      NODE_ENV: "production" as const,
      PORT: 5000,
      API_BASE_URL: vercelOrigin ?? "http://localhost:5000",
      FRONTEND_URL: vercelOrigin ?? "http://localhost:5173",
      CORS_ORIGINS: process.env.CORS_ORIGINS,
      MONGODB_URI: rawEnv.MONGODB_URI || "mongodb://127.0.0.1:27017/globalcraft",
      JWT_ACCESS_SECRET: "development-access-secret-change-me-in-production",
      JWT_REFRESH_SECRET: "development-refresh-secret-change-me-in-production",
      ACCESS_TOKEN_TTL: "15m",
      REFRESH_TOKEN_TTL: "7d",
      STRIPE_SECRET_KEY: rawEnv.STRIPE_SECRET_KEY || "sk_test_unconfigured",
      STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || "",
      STRIPE_API_VERSION: "2026-11-18.endive",
      STRIPE_PRICE_STARTER: process.env.STRIPE_PRICE_STARTER || "",
      STRIPE_PRICE_STUDIO: process.env.STRIPE_PRICE_STUDIO || "",
      STRIPE_PRICE_TRADE: process.env.STRIPE_PRICE_TRADE || "",
      STRIPE_METER_SAMPLE_EVENT: "globalcraft_sample_request",
      STRIPE_METER_REVISION_EVENT: "globalcraft_design_revision",
      STRIPE_METER_INSPECTION_EVENT: "globalcraft_quality_inspection",
      DEFAULT_DEPOSIT_PERCENT: 30,
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
      RESEND_API_KEY: process.env.RESEND_API_KEY || "",
      EMAIL_FROM: "noreply@globalcraft.local",
      OPENROUTER_KEY: rawEnv.OPENROUTER_KEY || "",
    };
