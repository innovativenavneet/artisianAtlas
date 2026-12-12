import { env } from "../config/env.ts";

export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "GlobalCraft TradeDesk API",
    version: "1.0.0",
    description:
      "Cross-border B2B sourcing, custom quotes, milestone production tracking, and Stripe Billing/Checkout/Invoicing API.",
  },
  servers: [
    {
      url: `${env.API_BASE_URL}/api/v1`,
      description: "API v1",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths: {
    "/health": {
      get: { summary: "Health check", responses: { "200": { description: "OK" } } },
    },
    "/ready": {
      get: { summary: "Readiness check", responses: { "200": { description: "Ready" } } },
    },
    "/auth/register": {
      post: { summary: "Register buyer or artisan", responses: { "201": { description: "Created" } } },
    },
    "/auth/login": {
      post: { summary: "Login", responses: { "200": { description: "Authenticated" } } },
    },
    "/auth/refresh": {
      post: { summary: "Rotate refresh token", responses: { "200": { description: "Rotated" } } },
    },
    "/auth/logout": {
      post: {
        summary: "Revoke refresh token",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Logged out" } },
      },
    },
    "/auth/me": {
      get: {
        summary: "Current user profile",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "User profile" } },
      },
    },
    "/companies/me": {
      get: { summary: "Read buyer company", security: [{ bearerAuth: [] }], responses: { "200": { description: "Company" } } },
      patch: { summary: "Update buyer company", security: [{ bearerAuth: [] }], responses: { "200": { description: "Updated" } } },
    },
    "/artisans": {
      get: { summary: "List artisans", responses: { "200": { description: "Artisans" } } },
    },
    "/artisans/{id}": {
      get: { summary: "Get artisan profile with products & reviews", responses: { "200": { description: "Artisan profile" } } },
    },
    "/artisans/profile": {
      post: { summary: "Create or update artisan profile", security: [{ bearerAuth: [] }], responses: { "200": { description: "Saved" } } },
    },
    "/products": {
      get: { summary: "Browse/filter products", responses: { "200": { description: "Products list" } } },
      post: { summary: "Create product", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } },
    },
    "/products/{id}": {
      get: { summary: "Get product detail", responses: { "200": { description: "Product" } } },
      patch: { summary: "Update product", security: [{ bearerAuth: [] }], responses: { "200": { description: "Updated" } } },
      delete: { summary: "Deactivate product", security: [{ bearerAuth: [] }], responses: { "200": { description: "Deactivated" } } },
    },
    "/uploads": {
      post: { summary: "Upload image/PDF attachment", security: [{ bearerAuth: [] }], responses: { "201": { description: "Uploaded" } } },
    },
    "/sourcing-requests": {
      post: { summary: "Create sourcing request", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } },
      get: { summary: "List role-scoped sourcing requests", security: [{ bearerAuth: [] }], responses: { "200": { description: "List" } } },
    },
    "/sourcing-requests/{id}": {
      get: { summary: "Get sourcing request detail", security: [{ bearerAuth: [] }], responses: { "200": { description: "Detail" } } },
    },
    "/sourcing-requests/{id}/assign": {
      patch: { summary: "Assign artisan (Admin)", security: [{ bearerAuth: [] }], responses: { "200": { description: "Assigned" } } },
    },
    "/sourcing-requests/{id}/quotes": {
      post: { summary: "Create draft quote (Admin)", security: [{ bearerAuth: [] }], responses: { "201": { description: "Quote created" } } },
    },
    "/quotes": {
      get: { summary: "List role-scoped quotes", security: [{ bearerAuth: [] }], responses: { "200": { description: "Quotes" } } },
    },
    "/quotes/{id}": {
      get: { summary: "Get quote detail", security: [{ bearerAuth: [] }], responses: { "200": { description: "Quote" } } },
    },
    "/quotes/{id}/submit": {
      post: { summary: "Submit quote & create Stripe Quote", security: [{ bearerAuth: [] }], responses: { "200": { description: "Submitted" } } },
    },
    "/quotes/{id}/accept": {
      post: { summary: "Accept quote and create immutable order", security: [{ bearerAuth: [] }], responses: { "200": { description: "Accepted" } } },
    },
    "/quotes/{id}/decline": {
      post: { summary: "Decline quote", security: [{ bearerAuth: [] }], responses: { "200": { description: "Declined" } } },
    },
    "/orders": {
      get: { summary: "List orders", security: [{ bearerAuth: [] }], responses: { "200": { description: "Orders" } } },
    },
    "/orders/{id}": {
      get: { summary: "Get order detail", security: [{ bearerAuth: [] }], responses: { "200": { description: "Order detail" } } },
    },
    "/orders/{id}/accept": {
      post: { summary: "Accept order fulfilment", security: [{ bearerAuth: [] }], responses: { "200": { description: "Accepted" } } },
    },
    "/orders/{id}/status": {
      patch: { summary: "Transition order status", security: [{ bearerAuth: [] }], responses: { "200": { description: "Updated" } } },
    },
    "/orders/{id}/milestones": {
      post: { summary: "Add production milestone", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } },
    },
    "/milestones/{id}": {
      patch: { summary: "Update milestone", security: [{ bearerAuth: [] }], responses: { "200": { description: "Updated" } } },
    },
    "/milestones/{id}/media": {
      post: { summary: "Attach progress photo/evidence", security: [{ bearerAuth: [] }], responses: { "201": { description: "Attached" } } },
    },
    "/orders/{id}/shipments": {
      post: { summary: "Add shipment tracking", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } },
    },
    "/orders/{id}/timeline": {
      get: { summary: "Order event timeline", security: [{ bearerAuth: [] }], responses: { "200": { description: "Timeline" } } },
    },
    "/orders/{id}/deposit-checkout": {
      post: { summary: "Create Stripe Checkout Session for deposit", security: [{ bearerAuth: [] }], responses: { "201": { description: "Checkout Session" } } },
    },
    "/orders/{id}/invoices": {
      post: { summary: "Create Stripe milestone/final invoice", security: [{ bearerAuth: [] }], responses: { "201": { description: "Invoice created" } } },
    },
    "/orders/{id}/payments": {
      get: { summary: "List order payments", security: [{ bearerAuth: [] }], responses: { "200": { description: "Payments" } } },
    },
    "/invoices": {
      get: { summary: "List role-scoped invoices", security: [{ bearerAuth: [] }], responses: { "200": { description: "Invoices" } } },
    },
    "/invoices/{id}": {
      get: { summary: "Get invoice detail", security: [{ bearerAuth: [] }], responses: { "200": { description: "Invoice" } } },
    },
    "/billing/plans": {
      get: { summary: "List sourcing membership plans", responses: { "200": { description: "Plans" } } },
    },
    "/billing/checkout-session": {
      post: { summary: "Start subscription Checkout Session", security: [{ bearerAuth: [] }], responses: { "201": { description: "Checkout Session" } } },
    },
    "/billing/subscription": {
      get: { summary: "Get buyer subscription & entitlements", security: [{ bearerAuth: [] }], responses: { "200": { description: "Subscription" } } },
    },
    "/billing/subscription/cancel": {
      post: { summary: "Cancel subscription", security: [{ bearerAuth: [] }], responses: { "200": { description: "Updated" } } },
    },
    "/billing/subscription/schedule-change": {
      post: { summary: "Schedule future plan change via Stripe Subscription Schedules", security: [{ bearerAuth: [] }], responses: { "201": { description: "Scheduled" } } },
    },
    "/billing/usage": {
      get: { summary: "Get current period usage & allowances", security: [{ bearerAuth: [] }], responses: { "200": { description: "Usage summary" } } },
    },
    "/billing/usage-events": {
      post: { summary: "Record idempotent usage event & emit Stripe meter event on overage", security: [{ bearerAuth: [] }], responses: { "201": { description: "Recorded" } } },
    },
    "/billing/credits": {
      get: { summary: "Get buyer billing credit grants & balance", security: [{ bearerAuth: [] }], responses: { "200": { description: "Credits" } } },
    },
    "/admin/companies/{id}/credits": {
      post: { summary: "Grant eligible billing credit (Admin)", security: [{ bearerAuth: [] }], responses: { "201": { description: "Granted" } } },
    },
    "/admin/test-clocks": {
      post: { summary: "Create Stripe Test Clock + test subscription (Admin, test mode)", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } },
    },
    "/admin/test-clocks/{id}/advance": {
      post: { summary: "Advance Stripe Test Clock & inspect invoices (Admin, test mode)", security: [{ bearerAuth: [] }], responses: { "200": { description: "Advanced" } } },
    },
    "/notifications": {
      get: { summary: "List notifications", security: [{ bearerAuth: [] }], responses: { "200": { description: "Notifications" } } },
    },
    "/notifications/{id}/read": {
      patch: { summary: "Mark notification read", security: [{ bearerAuth: [] }], responses: { "200": { description: "Read" } } },
    },
    "/reviews": {
      get: { summary: "List reviews", responses: { "200": { description: "Reviews" } } },
      post: { summary: "Submit order review (Buyer)", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } },
    },
    "/assistant/chat": {
      post: { summary: "AI Sourcing Assistant chat", responses: { "200": { description: "Reply & matches" } } },
    },
    "/webhooks/stripe": {
      post: { summary: "Stripe webhook receiver (raw body + signature verified)", responses: { "200": { description: "Processed" } } },
    },
  },
};
