import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { UserRole } from "../../src/common/constants/enums.ts";

// Ensure test env defaults before importing app
process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = "test-access-secret-with-more-than-32-chars";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-with-more-than-32-chars";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret_123";

const { app } = await import("../../src/app.ts");
const { env } = await import("../../src/config/env.ts");
const models = await import("../../src/models/index.ts");

function signTestToken(payload: {
  userId: string;
  email: string;
  role: UserRole;
  companyId?: string;
  artisanProfileId?: string;
}) {
  return jwt.sign(
    {
      sub: payload.userId,
      email: payload.email,
      role: payload.role,
      companyId: payload.companyId,
      artisanProfileId: payload.artisanProfileId,
      type: "access",
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" },
  );
}

describe("HTTP API validation, authorization, and Stripe webhook security", () => {
  const buyerUserId = new mongoose.Types.ObjectId().toString();
  const artisanUserId = new mongoose.Types.ObjectId().toString();
  const adminUserId = new mongoose.Types.ObjectId().toString();

  let buyerToken: string;
  let artisanToken: string;
  let adminToken: string;

  beforeAll(() => {
    buyerToken = signTestToken({
      userId: buyerUserId,
      email: "buyer@test.local",
      role: UserRole.BUYER,
    });
    artisanToken = signTestToken({
      userId: artisanUserId,
      email: "artisan@test.local",
      role: UserRole.ARTISAN,
    });
    adminToken = signTestToken({
      userId: adminUserId,
      email: "admin@test.local",
      role: UserRole.ADMIN,
    });
    void adminToken;
  });

  it("returns 200 on GET /api/v1/health and serves OpenAPI JSON", async () => {
    const healthRes = await request(app).get("/api/v1/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.status).toBe("ok");

    const openApiRes = await request(app).get("/openapi.json");
    expect(openApiRes.status).toBe(200);
    expect(openApiRes.body.openapi).toBe("3.1.0");
  });

  it("rejects unauthenticated requests to protected endpoints", async () => {
    const res = await request(app).get("/api/v1/orders");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("enforces RBAC: rejects buyer on admin-only endpoints and artisan on buyer-only endpoints", async () => {
    const adminRes = await request(app)
      .post("/api/v1/admin/test-clocks")
      .set("Authorization", `Bearer ${buyerToken}`)
      .send({ name: "Unauthorized Clock" });
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe("FORBIDDEN");

    const buyerRes = await request(app)
      .post("/api/v1/sourcing-requests")
      .set("Authorization", `Bearer ${artisanToken}`)
      .send({
        title: "Artisan trying buyer route",
        description: "Should fail role check immediately",
        productType: "Chair",
        quantity: 5,
        targetBudgetMinor: 100000,
        currency: "USD",
        destinationCountry: "US",
      });
    expect(buyerRes.status).toBe(403);
  });

  it("validates request bodies with Zod and returns structured VALIDATION_ERROR", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "not-an-email", password: "123", role: "BUYER" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("prevents buyers from modifying product prices or order statuses", async () => {
    const fakeProductId = new mongoose.Types.ObjectId().toString();
    const patchProductRes = await request(app)
      .patch(`/api/v1/products/${fakeProductId}`)
      .set("Authorization", `Bearer ${buyerToken}`)
      .send({ baseAmountMinor: 1 });
    expect(patchProductRes.status).toBe(403);

    const fakeOrderId = new mongoose.Types.ObjectId().toString();
    const patchOrderRes = await request(app)
      .patch(`/api/v1/orders/${fakeOrderId}/status`)
      .set("Authorization", `Bearer ${buyerToken}`)
      .send({ status: "CONFIRMED" });
    expect(patchOrderRes.status).toBe(403);
  });

  it("rejects invalid Stripe webhook signatures and returns 400", async () => {
    const missingSig = await request(app)
      .post("/api/v1/webhooks/stripe")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ id: "evt_fake", type: "invoice.paid" }));
    expect(missingSig.status).toBe(400);

    const invalidSig = await request(app)
      .post("/api/v1/webhooks/stripe")
      .set("Content-Type", "application/json")
      .set("Stripe-Signature", "t=12345,v1=bad_signature")
      .send(JSON.stringify({ id: "evt_fake", type: "invoice.paid" }));
    expect(invalidSig.status).toBe(400);
    expect(invalidSig.body.error.message).toMatch(/Invalid Stripe webhook signature/);
  });

  it("returns 200 on duplicate already-processed Stripe webhook event without re-applying", async () => {
    const createSpy = vi
      .spyOn(models.WebhookEventModel, "create")
      .mockRejectedValueOnce({ code: 11000 });
    const findOneSpy = vi
      .spyOn(models.WebhookEventModel, "findOne")
      .mockResolvedValueOnce({
        stripeEventId: "evt_dup_123",
        processingStatus: "PROCESSED",
      } as never);

    const { processVerifiedStripeEvent } = await import(
      "../../src/modules/webhooks/webhooks.routes.ts"
    );

    const result = await processVerifiedStripeEvent({
      id: "evt_dup_123",
      type: "invoice.paid",
      livemode: false,
      created: Math.floor(Date.now() / 1000),
      data: { object: { id: "in_123", object: "invoice" } },
    } as never);

    expect(result.status).toBe("deduplicated");
    createSpy.mockRestore();
    findOneSpy.mockRestore();
  });

  it("rejects creating a deposit checkout session on an unaccepted/expired quote", async () => {
    const companyId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const quoteId = new mongoose.Types.ObjectId();

    const companySpy = vi.spyOn(models.CompanyModel, "findOne").mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: companyId, ownerUserId: new mongoose.Types.ObjectId(buyerUserId) }),
    } as never);
    const orderSpy = vi.spyOn(models.OrderModel, "findById").mockResolvedValue({
      _id: orderId,
      buyerCompanyId: companyId,
      quoteId,
      depositPaid: false,
      depositAmountMinor: 30000,
      currency: "USD",
    } as never);
    const quoteSpy = vi.spyOn(models.QuoteModel, "findById").mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: quoteId, status: "EXPIRED" }),
    } as never);

    const res = await request(app)
      .post(`/api/v1/orders/${orderId.toString()}/deposit-checkout`)
      .set("Authorization", `Bearer ${buyerToken}`)
      .send({});

    expect(res.status).toBe(422);
    expect(res.body.error.message).toMatch(/not in ACCEPTED state/);

    companySpy.mockRestore();
    orderSpy.mockRestore();
    quoteSpy.mockRestore();
  });

  it("prevents creating an invoice that exceeds the remaining order balance", async () => {
    const orderId = new mongoose.Types.ObjectId();
    const orderSpy = vi.spyOn(models.OrderModel, "findById").mockResolvedValue({
      _id: orderId,
      orderNumber: "GC-2026-TEST",
      buyerCompanyId: new mongoose.Types.ObjectId(),
      totalMinor: 100000,
      currency: "USD",
    } as never);
    const paymentSpy = vi.spyOn(models.PaymentModel, "find").mockReturnValue({
      lean: vi.fn().mockResolvedValue([{ amountMinor: 30000 }]),
    } as never);
    const invoiceSpy = vi.spyOn(models.InvoiceModel, "find").mockReturnValue({
      lean: vi.fn().mockResolvedValue([]),
    } as never);

    const res = await request(app)
      .post(`/api/v1/orders/${orderId.toString()}/invoices`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        invoiceType: "MILESTONE",
        amountMinor: 80000, // remaining is 70000!
      });

    expect(res.status).toBe(422);
    expect(res.body.error.message).toMatch(/exceeds remaining/);

    orderSpy.mockRestore();
    paymentSpy.mockRestore();
    invoiceSpy.mockRestore();
  });

  it("returns deduplicated usage event when repeated with same idempotencyKey", async () => {
    const existingUsage = {
      _id: new mongoose.Types.ObjectId(),
      actionType: "sample_request",
      quantity: 1,
      idempotencyKey: "idem_key_unique_1234",
      includedInAllowance: 1,
      billableQuantity: 0,
      status: "RECORDED",
    };

    const usageSpy = vi.spyOn(models.UsageEventModel, "findOne").mockReturnValue({
      lean: vi.fn().mockResolvedValue(existingUsage),
    } as never);

    const res = await request(app)
      .post("/api/v1/billing/usage-events")
      .set("Authorization", `Bearer ${buyerToken}`)
      .send({
        actionType: "sample_request",
        quantity: 1,
        idempotencyKey: "idem_key_unique_1234",
      });

    expect(res.status).toBe(200);
    expect(res.body.meta.deduplicated).toBe(true);
    expect(res.body.data.idempotencyKey).toBe("idem_key_unique_1234");
    usageSpy.mockRestore();
  });

  it("allows public GET /api/v1/artisans and protects buyer/admin list routes", async () => {
    const artisanFindSpy = vi.spyOn(models.ArtisanProfileModel, "find").mockReturnValue({
      sort: vi.fn().mockReturnValue({
        skip: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue([{ businessName: "Aarav Woodworks" }]),
          }),
        }),
      }),
    } as never);
    const artisanCountSpy = vi
      .spyOn(models.ArtisanProfileModel, "countDocuments")
      .mockResolvedValueOnce(1 as never);

    const pubRes = await request(app).get("/api/v1/artisans");
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data[0].businessName).toBe("Aarav Woodworks");

    const quotesUnauth = await request(app).get("/api/v1/quotes");
    expect(quotesUnauth.status).toBe(401);

    const quotesArtisan = await request(app)
      .get("/api/v1/quotes")
      .set("Authorization", `Bearer ${artisanToken}`);
    expect(quotesArtisan.status).toBe(403);

    const invoicesArtisan = await request(app)
      .get("/api/v1/invoices")
      .set("Authorization", `Bearer ${artisanToken}`);
    expect(invoicesArtisan.status).toBe(403);

    const reviewArtisan = await request(app)
      .post("/api/v1/reviews")
      .set("Authorization", `Bearer ${artisanToken}`)
      .send({
        orderId: new mongoose.Types.ObjectId().toString(),
        rating: 5,
        title: "Great",
        comment: "Awesome workshop delivery",
      });
    expect(reviewArtisan.status).toBe(403);

    artisanFindSpy.mockRestore();
    artisanCountSpy.mockRestore();
  });

  it("validates assistant chat input and returns catalog-grounded matches", async () => {
    const invalidRes = await request(app).post("/api/v1/assistant/chat").send({ message: "a" });
    expect(invalidRes.status).toBe(400);

    const prodSpy = vi.spyOn(models.ProductModel, "find").mockReturnValue({
      populate: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue([
              {
                name: "Hand-carved Walnut Console",
                category: "Furniture",
                description: "Solid Indian walnut console",
                baseAmountMinor: 42000,
                currency: "USD",
                minOrderQuantity: 5,
                materials: ["Walnut"],
                artisanProfileId: { businessName: "Aarav Woodworks", location: "Jodhpur" },
              },
            ]),
          }),
        }),
      }),
    } as never);
    const artSpy = vi.spyOn(models.ArtisanProfileModel, "find").mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([
            {
              businessName: "Aarav Woodworks",
              location: "Jodhpur",
              craftSpecialties: ["Furniture"],
              leadTimeDays: 35,
            },
          ]),
        }),
      }),
    } as never);

    const okRes = await request(app)
      .post("/api/v1/assistant/chat")
      .send({ message: "Looking for walnut console furniture" });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.reply).toBeTruthy();
    expect(okRes.body.data.recommendedProducts.length).toBeGreaterThan(0);

    prodSpy.mockRestore();
    artSpy.mockRestore();
  });
});
