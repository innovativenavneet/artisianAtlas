# GlobalCraft TradeDesk — Backend

Cross-border B2B procurement, custom quoting, milestone production tracking, and Stripe Billing / Checkout / Invoicing backend built on Express 5, TypeScript (strict), Mongoose (MongoDB Atlas / local MongoDB), Zod, Pino, and the official Stripe Node SDK (`v23.3.0`, pinned API version `2026-11-18.endive`).

## Stack Note (Existing Repository Alignment)
Per `GlobalCraft_Backend_README.md` Section 3 (*"unless the repository already has an equivalent working setup"*), this workspace already configured **MongoDB + Mongoose** (`MONGODB_URI` in `.env`) and TypeScript `NodeNext` with `--experimental-strip-types`. All domain models, indexes, uniqueness constraints, and atomic idempotency guarantees are implemented in Mongoose models under `src/models/`.

## Environment Setup
Copy `.env.example` to `.env` at the repository root and configure:
- `MONGODB_URI` — MongoDB connection string (Atlas or local `docker-compose.yml`)
- `STRIPE_KEY` (or `STRIPE_SECRET_KEY`) — Stripe test-mode secret key (`sk_test_...`)
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret (`whsec_...`) from Stripe CLI or Dashboard
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` — >= 32 character secrets
- Optional: `CLOUDINARY_*` (falls back to local disk `/uploads`), `RESEND_API_KEY` (falls back to console logger), `OPENROUTER_KEY`

## Commands

```bash
# Start local MongoDB (optional if using MongoDB Atlas)
docker compose up -d

# Install dependencies
npm install

# Typecheck, lint, build
npm run typecheck -w backend
npm run lint -w backend
npm run build -w backend

# Seed plans, admin, artisan, buyer company, and products
npm run seed -w backend

# Provision Stripe Products, recurring Prices, and Billing Meters in test mode
npm run stripe:setup -w backend

# Run unit + integration tests
npm test -w backend

# Start development server (port 5000)
npm run dev -w backend
```

## Stripe Test-Mode Setup & Webhook Forwarding

1. Run `npm run stripe:setup -w backend` to automatically create:
   - Products & recurring monthly Prices: **Starter ($49)**, **Studio ($99)**, **Trade ($249)**
   - Billing Meters: `globalcraft_sample_request`, `globalcraft_design_revision`, `globalcraft_quality_inspection`
2. Forward webhooks locally using Stripe CLI:
   ```bash
   stripe listen --forward-to http://localhost:5000/api/v1/webhooks/stripe
   ```
3. Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET` in `.env`.
4. Events handled idempotently at `POST /api/v1/webhooks/stripe`:
   - `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`
   - `payment_intent.succeeded`, `payment_intent.payment_failed`
   - `invoice.created`, `invoice.finalized`, `invoice.paid`, `invoice.payment_failed`
   - `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - `subscription_schedule.created`, `subscription_schedule.updated`, `subscription_schedule.completed`, `subscription_schedule.released`, `subscription_schedule.canceled`

## API Documentation
- Swagger UI: `http://localhost:5000/docs`
- OpenAPI 3.1 JSON: `http://localhost:5000/openapi.json`
- Health / Readiness: `GET /api/v1/health`, `GET /api/v1/ready`

## Demo Flow
Run `npm run demo:stripe -w backend` (with MongoDB reachable and `STRIPE_KEY` configured) to execute the full Stripe test-mode walkthrough: subscription -> scheduled upgrade -> metered usage event -> sourcing request -> Stripe quote -> immutable order -> deposit checkout -> milestone -> final Stripe invoice.
