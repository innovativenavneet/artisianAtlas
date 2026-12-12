import Stripe from "stripe";
import { env } from "./env.ts";

export const PINNED_STRIPE_API_VERSION = env.STRIPE_API_VERSION as Stripe.LatestApiVersion;

let stripeClient: Stripe | null = null;

export function getStripeClient(): Stripe {
  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: PINNED_STRIPE_API_VERSION,
      appInfo: {
        name: "GlobalCraft TradeDesk",
        version: "1.0.0",
      },
    });
  }
  return stripeClient;
}

export function isStripeTestMode(): boolean {
  return env.STRIPE_SECRET_KEY.startsWith("sk_test_") || env.STRIPE_SECRET_KEY.startsWith("rk_test_");
}
