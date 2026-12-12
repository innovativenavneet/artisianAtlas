# GlobalCraft TradeDesk --- Backend Engineering README

> **Purpose:** This document is the source-of-truth implementation
> specification for an AI coding agent generating the GlobalCraft
> backend. Build the backend described here; do not silently omit
> modules, invent business rules, or replace Stripe integrations with
> mock checkout buttons.

## 1. Product overview

GlobalCraft TradeDesk is a cross-border sourcing and procurement
platform. It helps international interior-design studios, boutique
hotels, furniture retailers, and importers source customized furniture,
carpets, and handcrafted home décor from Indian artisans and
manufacturers.

The platform brings together:

-   Buyer business accounts and recurring sourcing memberships.
-   Product discovery and custom sourcing requests.
-   Formal quotations for made-to-order products.
-   Deposits and milestone/final payments.
-   Production milestones and progress evidence.
-   Usage-based services such as extra samples, design revisions, and
    quality inspections.
-   Invoices, subscription changes, payment history, and notifications.

### Primary customer

The paying customer is an international business outside India (for
example, a UK boutique hotel or US interior-design studio).
Artisans/manufacturers are suppliers and fulfilment partners. For the
MVP, GlobalCraft is operated by one eligible exporter/business Stripe
account that charges the international buyer. **Do not implement
automatic payouts to artisans or Stripe Connect transfers.**

### Example business flow

A boutique hotel in London subscribes to a sourcing plan, requests a
custom dining table, receives and accepts a quote, pays a deposit,
follows production updates, pays milestone/final invoices, and tracks
fulfilment. If it requests extra samples or inspections beyond its plan
allowance, those billable activities are recorded as metered usage or
billed as separately quoted services.

## 2. Goals and non-goals

### MVP goals

1.  Secure buyer, artisan, and admin accounts with role-based access.
2.  Product catalogue and custom sourcing requests.
3.  Buyer subscription plans using Stripe Billing.
4.  Usage allowances and overage tracking for sample requests, design
    revisions, and inspections.
5.  Custom quote lifecycle using Stripe Quotes where supported by the
    chosen account/API configuration.
6.  Deposit checkout for accepted custom orders.
7.  Production milestones, progress photos, and order timeline.
8.  Final/milestone invoices using Stripe Invoicing.
9.  Stripe Billing credit grants for eligible subscription/usage invoice
    credits, where supported and configured.
10. Subscription Schedules for planned plan changes.
11. Test Clocks for demonstrating subscription lifecycle changes in
    Stripe test mode.
12. Webhook-driven synchronization, audit trail, and idempotent event
    processing.

### Non-goals for this hackathon MVP

-   Automatic artisan payouts, escrow, or marketplace split payments.
-   Live customs-duty calculation or guaranteed shipping rates.
-   Real courier integrations (use a clearly labelled manual/demo
    tracking record initially).
-   Storing card numbers, CVCs, or bank credentials.
-   Treating AI-generated prices as authoritative. A human/admin must
    approve all quotes.
-   Claiming that Stripe features are available on every Indian Stripe
    account. Check account eligibility and test-mode support before
    relying on a feature in the demo.

## 3. Technology decisions

Use the following stack unless the repository already has an equivalent
working setup:

  Layer              Choice
  ------------------ ------------------------------------------------------
  Runtime            Node.js LTS
  Language           TypeScript, strict mode
  HTTP               Express
  Database           PostgreSQL
  ORM/migrations     Prisma
  Validation         Zod
  Authentication     JWT access token + refresh token
  Password hashing   Argon2id or bcrypt
  Payments           Official Stripe Node SDK
  File storage       Cloudinary (or S3-compatible adapter)
  Email              Resend adapter; console adapter in local development
  Logging            Pino
  Tests              Vitest or Jest + Supertest
  API docs           OpenAPI 3.1 / Swagger

Use a modular monolith. Do not introduce microservices, message brokers,
or unnecessary infrastructure for the hackathon.

## 4. Architecture and module boundaries

``` text
globalcraft-backend/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   ├── env.ts
│   │   ├── database.ts
│   │   ├── stripe.ts
│   │   └── storage.ts
│   ├── common/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── validation/
│   │   ├── pagination/
│   │   └── utils/
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── artisan-profiles/
│   │   ├── products/
│   │   ├── sourcing-requests/
│   │   ├── quotes/
│   │   ├── orders/
│   │   ├── milestones/
│   │   ├── subscriptions/
│   │   ├── usage/
│   │   ├── credits/
│   │   ├── invoices/
│   │   ├── payments/
│   │   ├── webhooks/
│   │   ├── uploads/
│   │   ├── notifications/
│   │   └── admin/
│   └── jobs/
├── tests/
│   ├── integration/
│   └── fixtures/
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

Each module should follow the same pattern where appropriate:

``` text
module-name/
├── module-name.routes.ts
├── module-name.controller.ts
├── module-name.service.ts
├── module-name.repository.ts
├── module-name.schemas.ts
└── module-name.types.ts
```

Controllers handle HTTP concerns only. Services implement business
rules. Repositories handle Prisma queries. Stripe calls belong in
dedicated Stripe service/adapters, not scattered through controllers.

## 5. Roles and authorization

### Roles

-   `BUYER`: international business customer; manages its own company
    profile, subscription, sourcing requests, quotes, orders, invoices,
    and usage.
-   `ARTISAN`: supplier/fulfilment partner; manages assigned products
    and assigned orders, accepts work, and posts production updates.
-   `ADMIN`: manages catalogue, assigns artisans, approves quotes,
    oversees orders, and views platform billing/usage.

### Authorization rules

-   A buyer can only read or modify records belonging to their own
    account/company.
-   An artisan can only access products and orders assigned to their
    artisan profile.
-   An artisan cannot change a quote's approved amount or mark a payment
    as paid.
-   Only the backend/webhook can mark Stripe payments, invoices, or
    subscriptions as paid/active.
-   Only admins or authorized quote owners can issue/approve a quote.
-   Never rely on a role, amount, user ID, Stripe ID, or status supplied
    by the browser without checking it against the database.
-   Use an authorization middleware on every protected route and
    object-level ownership checks in services.

## 6. Core business workflow

### 6.1 Buyer onboarding and membership

1.  Buyer registers a company account.
2.  Buyer selects a sourcing membership plan.
3.  Backend creates/reuses a Stripe Customer.
4.  Backend creates a Stripe Checkout Session in subscription mode for
    the selected server-configured Price ID.
5.  Stripe confirms payment/subscription through webhook.
6.  Backend updates local subscription state only after verified Stripe
    events.

### 6.2 Sourcing request and quote

1.  Buyer creates a sourcing request with product type, dimensions,
    material, quantity, destination country, target budget, and
    reference files.
2.  Admin reviews request and assigns an artisan.
3.  Admin creates a quote with line items, currency, expiry, terms,
    shipping estimate, and tax treatment where applicable.
4.  Backend creates a Stripe Quote using supported Stripe Quote APIs and
    configured Price/Product data where feasible.
5.  Buyer views quote and accepts or declines it.
6.  Acceptance must be confirmed through the Stripe Quote acceptance
    flow/API and/or verified Stripe event according to the actual Stripe
    API version. Store Stripe Quote ID and status.
7.  Once accepted, create the order from a frozen snapshot of the
    accepted quote. Do not allow later product catalogue edits to alter
    the accepted order.

If Stripe Quotes cannot represent the exact custom line-item or deposit
structure required by the account/API configuration, preserve the
platform's own quote as the commercial record and use Stripe
Checkout/Invoices for collection. Clearly document this fallback; do not
pretend a Stripe Quote was created if it was not.

### 6.3 Deposit and production

1.  Buyer pays the configured deposit (default demo value: 30% of
    accepted order total) through Stripe Checkout in one-time payment
    mode.
2.  Backend creates a pending payment record before redirecting to
    Stripe.
3.  Stripe webhook confirms successful payment.
4.  Order moves to `CONFIRMED` only after verified deposit payment and
    required admin acceptance.
5.  Artisan starts production and adds milestone updates with photos.
6.  Admin/artisan marks milestone evidence submitted; buyer can view it.
7.  Admin issues milestone/final invoice for the remaining amount or
    agreed milestone amount.
8.  Buyer pays the hosted Stripe invoice.
9.  Backend verifies `invoice.paid`; order can move to `READY_TO_SHIP`
    only when the full required amount has been paid.
10. Admin records shipment/tracking details; buyer follows delivery
    status.

### 6.4 Usage-based services

Track billable actions against the buyer's subscription period:

-   `sample_request`
-   `design_revision`
-   `quality_inspection`

Each plan has an included monthly allowance. When an action is
requested: 1. Authenticate buyer and verify active subscription/period.
2. Check remaining included allowance and any applicable credits. 3.
Create a durable usage record with unique idempotency key. 4. If the
action is billable, create a Stripe Billing meter event using the
meter's configured event name and customer identifier. 5. Store the
Stripe meter event identifier/response when available. 6. Do not charge
directly from the browser. 7. Surface usage and estimated overage to the
buyer.

Do not send duplicate meter events on API retries. The service must use
a unique internal usage-event ID and Stripe's supported meter-event
idempotency mechanism for the selected API version.

## 7. Stripe integration requirements

Use the official Stripe Node SDK. Pin and document the Stripe API
version used by the project. Keep all Stripe calls behind
`src/modules/**/stripe*.service.ts` or dedicated adapters. Never expose
secret keys to the frontend.

### 7.1 Stripe Billing --- recurring sourcing plans

Create Stripe Products and recurring Prices in the Stripe Dashboard or a
seed/setup script. Store only Price IDs in server
configuration/database; never accept arbitrary Price IDs from the
client.

Suggested demo plans (illustrative; validate pricing with users):

  ------------------------------------------------------------------------
  Plan                                 Monthly price Included allowance
  --------------------- ---------------------------- ---------------------
  Starter                                       \$49 2 sample requests, 2
                                                     design revisions

  Studio                                        \$99 5 sample requests, 5
                                                     design revisions, 1
                                                     inspection

  Trade                                        \$249 15 sample requests,
                                                     10 design revisions,
                                                     3 inspections
  ------------------------------------------------------------------------

The exact allowances are application business rules. Keep them in plan
configuration/database and do not assume Stripe itself enforces all
included quotas.

Implement: - Create Checkout Session in `subscription` mode. - Customer
creation/reuse. - Subscription status synchronization. - Subscription
cancellation (at period end and immediate where allowed). - Plan
change/upgrade/downgrade. - Billing portal session if enabled for the
account. - Current period start/end and entitlement calculation. -
Graceful handling of `incomplete`, `past_due`, `unpaid`, `canceled`, and
trial states.

Relevant events include `checkout.session.completed`,
`customer.subscription.created`, `customer.subscription.updated`,
`customer.subscription.deleted`, and invoice payment events. Verify
exact event payloads against the pinned Stripe API version.

### 7.2 Stripe Billing Meters --- usage-based billing

Configure meter definitions in Stripe for billable usage. Example meter
event names:

-   `globalcraft_sample_request`
-   `globalcraft_design_revision`
-   `globalcraft_quality_inspection`

Create corresponding metered recurring Prices and attach them to the
appropriate subscription configuration if using direct metered
subscription billing. The backend records usage only after the business
action is authorized and accepted.

Important: - Do not meter included usage unless the plan design
intentionally meters all usage and applies allowances/credits through
Stripe's supported billing-credit model. - Do not double bill an action
through both an application overage invoice and a Stripe meter. - Make
usage reporting auditable and reconcilable. - Handle asynchronous meter
aggregation; do not promise that a just-created event will instantly
appear in an invoice preview. - Keep a local usage ledger as the source
for operational reporting.

### 7.3 Stripe Billing credits / credit grants

Use Stripe Billing credit grants only for supported Billing use cases
and eligible invoice items (for example, eligible metered usage).
Credits can represent promotional or prepaid service allowances, subject
to Stripe's supported credit-grant rules.

Implement: - Admin grant/revoke workflow where supported. - Store Stripe
credit grant ID, customer ID, amount, currency, category, effective
dates, and status. - Show buyer's credit balance/ledger from verified
Stripe data plus local audit records. - Clearly distinguish promotional
credits from cash refunds. - Never describe a credit grant as a
withdrawable cash wallet. - Confirm credit applicability to the
configured metered Prices and invoice types before using it in the demo.

If Stripe Billing credits are unavailable for the account or do not
apply to the intended invoice items, keep credits as an application
entitlement and do not claim Stripe applied them to the invoice.

### 7.4 Stripe Quotes --- custom procurement proposals

Use Stripe Quotes for formal commercial proposals where the supported
Stripe Quote API and account configuration permit it.

Quote fields should include: - Buyer/customer. - Currency. -
Product/line-item descriptions. - Quantity and unit amount. - Shipping
estimate as a distinct line item where appropriate. - Tax configuration
where applicable. - Expiration date. - Terms and custom metadata
(`sourcingRequestId`, `buyerCompanyId`).

Store local and Stripe quote IDs, status, total, currency, expiry, and
immutable line-item snapshot.

Quote statuses: `DRAFT`, `PENDING`, `ACCEPTED`, `DECLINED`, `EXPIRED`,
`CANCELED`.

Do not mark a quote accepted merely because the frontend says so. Use
the Stripe-supported acceptance workflow and verify the resulting Stripe
object/event. Once accepted, create an immutable local order snapshot.

### 7.5 Stripe Checkout --- deposits

Use Checkout Sessions in `payment` mode for deposits. The server
calculates the deposit from the accepted quote/order snapshot.

Requirements: - Validate the buyer owns the order. - Validate quote is
accepted and not expired. - Check deposit has not already been paid or a
valid session already exists. - Calculate amount in integer minor units
using currency-specific rules; do not assume every currency has two
decimal places. - Use the order's agreed currency and Stripe-supported
presentment/settlement rules. - Store Checkout Session and PaymentIntent
IDs. - Include internal order/payment IDs in Stripe metadata (never
sensitive personal data). - Set success and cancel URLs from trusted
server configuration. - Use Stripe-hosted Checkout; never collect card
details directly.

### 7.6 Stripe Invoicing --- milestones and final balance

Create Stripe invoices for approved milestone/final amounts. Reuse the
buyer's Stripe Customer. Add invoice items with clear descriptions and
internal order/milestone metadata. Finalize and send/host the invoice
according to the configured collection method.

Rules: - Sum successful payments before calculating outstanding
balance. - Prevent invoice totals from exceeding the remaining order
balance. - Do not issue duplicate invoices on retries. - Store Stripe
Invoice ID, hosted invoice URL, PDF URL if available, due date,
currency, amount, and status. - Update payment/order state only after
verified Stripe invoice/payment events. - Handle `draft`, `open`,
`paid`, `void`, and `uncollectible` states as applicable.

### 7.7 Subscription Schedules

Use Stripe Subscription Schedules to demonstrate future-dated plan
changes, such as a Studio buyer moving to Trade at the next renewal, or
a temporary seasonal plan.

Implement: - Admin/buyer-authorized schedule creation. - Current and
future phase summaries. - Schedule cancellation/release as
appropriate. - Local schedule ID and status synchronization. -
Validation that phase dates and Price IDs are valid. - No direct
database-only plan change that contradicts Stripe's subscription state.

### 7.8 Test Clocks

Implement an admin-only test-mode utility to: - Create a Stripe Test
Clock. - Create a test Customer attached to the clock. - Create a test
subscription for that customer. - Advance the clock to simulate renewal,
plan changes, and invoice generation. - Retrieve resulting
subscription/invoice state and display a demo report.

Test Clocks are for Stripe test-mode simulations, not production
customers. Check which Stripe objects/features support Test Clocks in
the pinned API version. Do not mix test-clock customers with normal
live-mode customers.

### 7.9 Webhooks --- mandatory source of payment truth

Expose `POST /api/v1/webhooks/stripe` using raw request body parsing.
Verify the `Stripe-Signature` with the webhook endpoint secret before
processing.

Requirements: - Store every Stripe event ID in `webhook_events` with a
unique constraint. - Claim/process events atomically so
concurrent/retried delivery cannot double-apply business effects. -
Return 2xx for already-processed events. - Return 5xx for transient
processing failures so Stripe can retry. - Keep handlers small; call
domain services. - Do not trust the success redirect as proof of
payment. - Reconcile important objects by retrieving them from Stripe
when event payload is insufficient.

At minimum handle relevant versions of: - `checkout.session.completed` -
`checkout.session.async_payment_succeeded` -
`checkout.session.async_payment_failed` - `payment_intent.succeeded` -
`payment_intent.payment_failed` - `invoice.created` -
`invoice.finalized` - `invoice.paid` - `invoice.payment_failed` -
`customer.subscription.created` - `customer.subscription.updated` -
`customer.subscription.deleted` - `subscription_schedule.created` -
`subscription_schedule.updated` - `subscription_schedule.completed` -
`billing.meter_event`/meter-related events only if emitted/supported by
the selected Stripe API version.

Do not assume every listed event is emitted for every workflow. Confirm
actual event names and payloads in Stripe documentation and Dashboard
for the pinned API version.

## 8. Database model requirements

Generate a complete Prisma schema with relations, indexes, unique
constraints, and enums. Use UUID or CUID primary keys consistently.
Monetary amounts must be integers in minor units plus an ISO currency
code; handle zero-decimal currencies correctly.

Required models (minimum):

### Identity and catalogue

-   `User`: email (unique), passwordHash, name, role, status,
    timestamps.
-   `Company`: buyer company name, country, business details, owner/user
    relation.
-   `ArtisanProfile`: user relation, business name, location,
    description, verification status.
-   `Product`: artisan relation, category, name, description, base
    amount/currency, active status.
-   `ProductImage`: product, URL, sort order.
-   `Address`: company/user, address lines, city, region, postal code,
    country, phone.

### Procurement and production

-   `SourcingRequest`: buyer company, requester, description, product
    type, quantity, dimensions/material preferences, target
    budget/currency, destination, status.
-   `SourcingRequestFile`: request, URL, MIME type, original filename.
-   `Quote`: sourcing request, buyer, Stripe Quote ID, status, currency,
    subtotal, shipping, tax, total, expiry, terms, accepted timestamp.
-   `QuoteLineItem`: quote, description, quantity, unit amount,
    currency, line total, immutable product snapshot.
-   `Order`: accepted quote, buyer company, artisan, order number,
    currency, total, deposit amount, amount paid, order status, shipping
    address snapshot.
-   `OrderItem`: order, product reference (nullable if custom),
    immutable item/customization snapshot, quantity, unit amount.
-   `Milestone`: order, title, description, amount, due date, status,
    completion timestamp.
-   `MilestoneMedia`: milestone, uploaded file URL, caption, uploader.
-   `Shipment`: order, carrier, tracking number, status, dispatch and
    estimated delivery dates.

### Billing and Stripe

-   `StripeCustomer`: user/company, Stripe customer ID (unique),
    livemode flag.
-   `Subscription`: company, Stripe subscription ID (unique), Stripe
    customer ID, Price ID, plan code, status, current period dates,
    cancel-at-period-end.
-   `SubscriptionSchedule`: local subscription, Stripe schedule ID
    (unique), status, phases snapshot.
-   `UsageEvent`: company, event type, quantity, event timestamp, unique
    idempotency key, Stripe meter event identifier, status.
-   `CreditGrant`: company, Stripe credit grant ID (unique where
    present), amount, currency, category, effective/expiry dates,
    status.
-   `Payment`: order, Stripe Checkout Session ID, PaymentIntent ID,
    amount, currency, type (`DEPOSIT`, `MILESTONE`, `FINAL`, `REFUND`),
    status.
-   `Invoice`: order/company, Stripe invoice ID (unique), amount,
    currency, status, hosted URL, due date, invoice type.
-   `WebhookEvent`: Stripe event ID (unique), event type, payload JSON
    (redact sensitive fields), processing status, attempts, processed
    timestamp, error.
-   `AuditLog`: actor, action, entity type/id, metadata JSON, timestamp.
-   `Notification`: recipient, type, title, body, read timestamp.

Use database transactions for state changes involving multiple local
records. Add indexes for foreign keys, status fields, Stripe IDs, and
common buyer/order lookups. Do not store full card data or unnecessary
sensitive personal information.

## 9. REST API contract

All endpoints use `/api/v1`. Return JSON. Use a consistent response
envelope:

Success:

``` json
{
  "data": {},
  "meta": {}
}
```

Error:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A human-readable message",
    "details": []
  }
}
```

Use appropriate HTTP status codes. Validate all request bodies, params,
and query strings with Zod. Add pagination (`page`, `limit`) to list
endpoints.

### Authentication

  Method   Endpoint           Access          Purpose
  -------- ------------------ --------------- ------------------------
  POST     `/auth/register`   Public          Register buyer/artisan
  POST     `/auth/login`      Public          Login
  POST     `/auth/refresh`    Refresh token   Rotate refresh token
  POST     `/auth/logout`     Authenticated   Revoke refresh token
  GET      `/auth/me`         Authenticated   Current user

### Companies and profiles

  Method   Endpoint              Access        Purpose
  -------- --------------------- ------------- -------------------------------
  GET      `/companies/me`       Buyer         Read company
  PATCH    `/companies/me`       Buyer         Update company
  GET      `/artisans`           Buyer/Admin   Browse artisans
  POST     `/artisans/profile`   Artisan       Create/update artisan profile

### Catalogue

  Method   Endpoint          Access          Purpose
  -------- ----------------- --------------- ------------------------
  GET      `/products`       Public          Browse/filter products
  GET      `/products/:id`   Public          Product detail
  POST     `/products`       Artisan/Admin   Create product
  PATCH    `/products/:id`   Owner/Admin     Update product
  DELETE   `/products/:id`   Owner/Admin     Deactivate product

### Sourcing requests and quotes

  ---------------------------------------------------------------------------------------
  Method            Endpoint                          Access            Purpose
  ----------------- --------------------------------- ----------------- -----------------
  POST              `/sourcing-requests`              Buyer             Create request

  GET               `/sourcing-requests`              Owner/Admin       List requests

  GET               `/sourcing-requests/:id`          Owner/assigned    Request detail
                                                      artisan/Admin     

  PATCH             `/sourcing-requests/:id/assign`   Admin             Assign artisan

  POST              `/sourcing-requests/:id/quotes`   Admin             Create quote

  GET               `/quotes/:id`                     Buyer owner/Admin Read quote

  POST              `/quotes/:id/submit`              Admin             Create/submit
                                                                        Stripe Quote

  POST              `/quotes/:id/accept`              Buyer owner       Accept through
                                                                        verified Stripe
                                                                        flow

  POST              `/quotes/:id/decline`             Buyer owner       Decline quote
  ---------------------------------------------------------------------------------------

### Orders and production

  ------------------------------------------------------------------------------------
  Method            Endpoint                   Access              Purpose
  ----------------- -------------------------- ------------------- -------------------
  GET               `/orders`                  Role-scoped         List orders

  GET               `/orders/:id`              Order               Order detail
                                               participant/Admin   

  POST              `/orders/:id/accept`       Assigned            Accept fulfilment
                                               artisan/Admin       

  POST              `/orders/:id/milestones`   Assigned            Add milestone
                                               artisan/Admin       

  PATCH             `/milestones/:id`          Assigned            Update milestone
                                               artisan/Admin       

  POST              `/milestones/:id/media`    Assigned            Attach progress
                                               artisan/Admin       evidence

  POST              `/orders/:id/shipments`    Admin               Add
                                                                   shipment/tracking

  GET               `/orders/:id/timeline`     Order participant   Timeline
  ------------------------------------------------------------------------------------

### Subscription, usage and credits

  -----------------------------------------------------------------------------------------------
  Method            Endpoint                                  Access            Purpose
  ----------------- ----------------------------------------- ----------------- -----------------
  GET               `/billing/plans`                          Public            List configured
                                                                                plans

  POST              `/billing/checkout-session`               Buyer             Start
                                                                                subscription
                                                                                Checkout

  GET               `/billing/subscription`                   Buyer             Current
                                                                                subscription

  POST              `/billing/subscription/cancel`            Buyer             Cancel per policy

  POST              `/billing/subscription/schedule-change`   Buyer/Admin       Schedule plan
                                                                                change

  GET               `/billing/usage`                          Buyer             Usage and
                                                                                allowances

  POST              `/billing/usage-events`                   Buyer/service     Record eligible
                                                                                billable action

  GET               `/billing/credits`                        Buyer             Credit
                                                                                balance/ledger

  POST              `/admin/companies/:id/credits`            Admin             Grant eligible
                                                                                credit

  POST              `/admin/test-clocks`                      Admin, test mode  Create test clock
                                                              only              

  POST              `/admin/test-clocks/:id/advance`          Admin, test mode  Advance clock
                                                              only              
  -----------------------------------------------------------------------------------------------

### Payments and invoices

  ----------------------------------------------------------------------------------------
  Method            Endpoint                         Access              Purpose
  ----------------- -------------------------------- ------------------- -----------------
  POST              `/orders/:id/deposit-checkout`   Buyer owner         Create deposit
                                                                         Checkout Session

  POST              `/orders/:id/invoices`           Admin               Create
                                                                         milestone/final
                                                                         invoice

  GET               `/invoices/:id`                  Invoice owner/Admin Invoice details

  GET               `/orders/:id/payments`           Order               Payment history
                                                     participant/Admin   
  ----------------------------------------------------------------------------------------

### Webhooks and health

  --------------------------------------------------------------------------
  Method            Endpoint             Access            Purpose
  ----------------- -------------------- ----------------- -----------------
  POST              `/webhooks/stripe`   Stripe signature  Stripe webhook
                                                           receiver

  GET               `/health`            Public            Health check

  GET               `/ready`             Internal          DB/dependency
                                                           readiness
  --------------------------------------------------------------------------

For every endpoint, generate Zod schemas, controller, service,
repository, authorization checks, OpenAPI documentation, and tests. Do
not leave placeholder routes that return hardcoded success.

## 10. Order and payment state machines

Keep order status separate from payment status and subscription status.

### Order statuses

`DRAFT → QUOTED → QUOTE_ACCEPTED → AWAITING_DEPOSIT → CONFIRMED → IN_PRODUCTION → QUALITY_CHECK → AWAITING_FINAL_PAYMENT → READY_TO_SHIP → SHIPPED → DELIVERED`

Terminal/exception states: `CANCELLED`, `ON_HOLD`, `DISPUTED`.

### Payment statuses

`PENDING`, `PROCESSING`, `SUCCEEDED`, `FAILED`, `REFUNDED`,
`PARTIALLY_REFUNDED`.

Payment types: `DEPOSIT`, `MILESTONE`, `FINAL`, `REFUND`.

### Subscription statuses

Mirror Stripe's actual subscription status in a normalized local field.
Do not invent an active state based only on a successful browser
redirect.

Validate every state transition in a domain service. Record each
transition in `AuditLog` or an `OrderStatusHistory` table.

## 11. Money, currencies, taxes, and export rules

-   Use integer minor units and ISO 4217 currency codes.
-   Implement currency exponent handling; not every currency has two
    decimal places.
-   Persist the agreed order currency and accepted quote amount as
    immutable snapshots.
-   Do not perform exchange-rate conversion without a trusted rate
    source and a stored rate/timestamp.
-   Clearly distinguish product amount, shipping estimate, tax,
    customs/duties, and total.
-   Do not claim taxes, import duties, or shipping are included unless
    calculated and agreed.
-   Never trust frontend-supplied totals, deposit percentages,
    discounts, or invoice balances.
-   Stripe account eligibility, international payment support, export
    purpose codes, authentication requirements, and India-specific rules
    must be verified with the actual Stripe account before live
    payments.
-   Build and demonstrate using Stripe test mode. Never put live keys in
    source control.

## 12. Security, reliability, and observability

Required: - Helmet, CORS allowlist, rate limiting, request size
limits. - Zod validation and parameterized ORM queries. - Password
hashing and refresh-token rotation/revocation. - Secure cookies if
cookies are used; otherwise document token storage expectations. -
Role-based and record-level authorization. - Stripe webhook signature
verification with raw body. - Idempotency for payment-session creation,
invoice creation, usage events, and webhook processing. - Database
transactions for related state changes. - File upload MIME/size
validation and signed upload flow. - Secrets only in environment
variables. - Pino structured logs with request IDs. - Redact access
tokens, secrets, payment details, and personal data from logs. -
Consistent error middleware; no stack traces in production responses. -
Audit important admin, quote, subscription, payment, credit, and order
actions.

## 13. Environment variables

Generate `.env.example` with placeholders only:

``` env
NODE_ENV=development
PORT=5000
API_BASE_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5173

DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/globalcraft
JWT_ACCESS_SECRET=replace_me
JWT_REFRESH_SECRET=replace_me
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d

STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_WEBHOOK_SECRET=whsec_replace_me
STRIPE_API_VERSION=PINNED_VERSION
STRIPE_PRICE_STARTER=price_replace_me
STRIPE_PRICE_STUDIO=price_replace_me
STRIPE_PRICE_TRADE=price_replace_me
STRIPE_METER_SAMPLE_EVENT=globalcraft_sample_request
STRIPE_METER_REVISION_EVENT=globalcraft_design_revision
STRIPE_METER_INSPECTION_EVENT=globalcraft_quality_inspection

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

RESEND_API_KEY=
EMAIL_FROM=

OPENAI_API_KEY=
```

Validate environment variables at startup and fail fast with a clear
message if required variables are missing. Do not require optional
AI/email/storage credentials to run core tests; provide local adapters
or feature flags.

## 14. Local development and scripts

Generate scripts for:

``` bash
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm test
npm run test:integration
npm run seed
```

Provide: - `docker-compose.yml` for local PostgreSQL if useful. - Prisma
migrations and seed script. - Seed admin, demo artisan, demo buyer
company, products, and plan configuration. - No real Stripe secret keys
in seed data. - A Stripe CLI webhook-forwarding instruction in the
README. - A demo script showing subscription, quote, deposit, production
update, invoice, and final payment.

## 15. Testing and acceptance criteria

The backend is not complete until these scenarios pass.

### Authentication and permissions

-   Buyer can register/login and access only their company records.
-   Artisan cannot access an unrelated artisan's order.
-   Buyer cannot modify product price or payment status.
-   Admin-only endpoints reject non-admin users.

### Procurement

-   Buyer can create a sourcing request.
-   Admin can assign an artisan and issue a quote.
-   Buyer can accept/decline an eligible quote.
-   Accepted quote creates an immutable order snapshot.
-   Expired/declined quote cannot create an order or deposit session.

### Stripe Billing

-   Buyer can start a subscription Checkout Session using a
    server-configured Price ID.
-   Verified Stripe webhook updates subscription state.
-   Duplicate webhook delivery does not duplicate state changes.
-   Scheduled plan change is represented in Stripe and local state.
-   Test Clock demo can advance a test subscription and retrieve
    resulting state.

### Usage and credits

-   Included allowance is calculated correctly.
-   Repeated request with same idempotency key does not create duplicate
    usage.
-   Billable overage creates one meter event.
-   Credits are only applied where Stripe supports the configured
    invoice/price combination.
-   Usage ledger can be reconciled against Stripe.

### Quotes, orders, and payments

-   Accepted quote creates an order with correct currency and amount.
-   Deposit amount is calculated server-side.
-   Checkout completion is confirmed only through verified
    webhook/retrieval.
-   Failed or cancelled payment does not mark order paid.
-   Milestone/final invoice cannot exceed outstanding balance.
-   `invoice.paid` updates invoice/payment/order consistently.
-   Order cannot become `READY_TO_SHIP` until all required payments are
    verified.

### Reliability

-   Invalid webhook signature is rejected.
-   Duplicate and concurrent webhook events are idempotent.
-   Stripe API errors are handled without corrupting local state.
-   All endpoints have validation and authorization tests.
-   `npm run build`, `npm run typecheck`, and tests pass.

## 16. Build order for the coding agent

Implement in small, runnable stages. After each stage, run typecheck and
tests.

1.  Scaffold TypeScript Express app, configuration, error handling,
    logging, health endpoints.
2.  Prisma schema, migrations, seed data, repository conventions.
3.  Authentication, refresh tokens, RBAC and ownership checks.
4.  Companies, artisan profiles, products and uploads.
5.  Sourcing requests, quote domain model, and Stripe Quotes adapter.
6.  Orders, order state machine, milestones and timeline.
7.  Stripe Customer and subscription Checkout/Billing webhooks.
8.  Usage ledger, Billing meter events, plan allowances and credits.
9.  Deposit Checkout, milestone/final Invoicing and payment webhooks.
10. Subscription Schedules and test-clock admin utilities.
11. Notifications, OpenAPI documentation and integration tests.
12. End-to-end demo verification and deployment instructions.

Do not generate the entire backend as one giant file. Keep modules
small, typed, testable, and independently understandable.

## 17. Instructions to the AI coding agent

You are acting as a senior backend engineer implementing GlobalCraft
TradeDesk.

Follow these instructions strictly:

1.  Read this complete README before writing code.
2.  Inspect the existing repository first. Preserve working code and
    conventions; do not overwrite files blindly.
3.  Before implementation, produce a short plan listing files to
    create/change and any conflicts with the existing project.
4.  Implement the backend in the build order in Section 16.
5.  Use TypeScript strict mode, Prisma, Zod, and the official Stripe
    Node SDK.
6.  Use real Stripe test-mode API integrations for features being
    demonstrated. Do not substitute fake payment success.
7.  Before implementing a Stripe feature, verify its current API, SDK
    method names, account prerequisites, API-version behavior, and
    test-mode support against official Stripe documentation. Do not
    hallucinate SDK methods or event names.
8.  If a Stripe feature is unavailable for the account or unsuitable for
    the required workflow, explain the limitation and implement a
    clearly labelled fallback. Never claim a Stripe object was created
    if it was not.
9.  Never expose secret keys, trust frontend totals, store card data, or
    mark payments successful from a redirect.
10. Add migrations, validation, authorization, error handling, logs, and
    tests with each module.
11. Keep business rules in services, not controllers.
12. Use database transactions and idempotency for all
    payment/usage/webhook operations.
13. After each stage, report files changed, commands run, test results,
    and any manual Stripe Dashboard configuration still required.
14. Do not leave TODOs or mock responses in core authentication, quote,
    subscription, deposit, invoice, or webhook flows.
15. If a required product decision is genuinely unspecified, state the
    assumption and choose the simplest safe MVP behavior rather than
    silently inventing a complex feature.

### Required final deliverables from the coding agent

-   Complete runnable backend source.
-   Prisma schema and migrations.
-   `.env.example`.
-   Seed script with demo data.
-   Stripe setup guide listing required Products, Prices, meters,
    webhook events, and test-mode configuration.
-   OpenAPI/Swagger documentation.
-   Unit and integration tests.
-   README with setup, run, test, and deployment instructions.
-   A concise end-to-end demo walkthrough.

**Definition of done:** A demo buyer can subscribe, create a sourcing
request, receive and accept a quote, pay a deposit, follow production
milestones, receive/pay an invoice, and see accurate order/payment
state. The demo must also show at least one metered usage event and one
subscription schedule/test-clock scenario in Stripe test mode.
