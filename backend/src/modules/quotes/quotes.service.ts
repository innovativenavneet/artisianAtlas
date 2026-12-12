import crypto from "node:crypto";
import mongoose from "mongoose";
import {
  OrderStatus,
  QuoteStatus,
  SourcingRequestStatus,
  UserRole,
} from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { buildPaginationMeta } from "../../common/pagination/pagination.ts";
import { calculateDepositMinor, normalizeCurrency } from "../../common/utils/currency.ts";
import { env } from "../../config/env.ts";
import {
  AddressModel,
  CompanyModel,
  OrderModel,
  ProductModel,
  QuoteModel,
  SourcingRequestModel,
} from "../../models/index.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { createNotification } from "../notifications/notifications.service.ts";
import { ensureStripeCustomerForCompany } from "../subscriptions/stripe-customer.service.ts";
import type { CreateQuoteInput } from "./quotes.schemas.ts";
import {
  acceptStripeQuoteIfPresent,
  cancelStripeQuoteIfPresent,
  createAndFinalizeStripeQuote,
} from "./stripe-quotes.service.ts";

export async function createQuoteForRequest(
  actor: AuthenticatedUser,
  sourcingRequestId: string,
  input: CreateQuoteInput,
  requestId?: string,
) {
  const sourcingRequest = await SourcingRequestModel.findById(sourcingRequestId);
  if (!sourcingRequest) {
    throw AppError.notFound("SourcingRequest");
  }
  if (input.expiresAt.getTime() <= Date.now()) {
    throw AppError.badRequest("Quote expiry date must be in the future");
  }

  const currency = normalizeCurrency(input.currency);
  const builtLineItems = [];
  let subtotalMinor = 0;

  for (const item of input.lineItems) {
    let productSnapshot: Record<string, unknown> = {
      description: item.description,
      customizationSnapshot: item.customizationSnapshot ?? {},
    };
    if (item.productId) {
      const product = await ProductModel.findById(item.productId).lean();
      if (!product) {
        throw AppError.notFound(`Product ${item.productId}`);
      }
      productSnapshot = {
        ...productSnapshot,
        productName: product.name,
        category: product.category,
        baseAmountMinor: product.baseAmountMinor,
        productCurrency: product.currency,
      };
    }

    const lineTotalMinor = item.quantity * item.unitAmountMinor;
    subtotalMinor += lineTotalMinor;
    builtLineItems.push({
      productId: item.productId ? new mongoose.Types.ObjectId(item.productId) : null,
      description: item.description,
      quantity: item.quantity,
      unitAmountMinor: item.unitAmountMinor,
      currency,
      lineTotalMinor,
      productSnapshot,
    });
  }

  const totalMinor = subtotalMinor + input.shippingMinor + input.taxMinor;

  const quote = await QuoteModel.create({
    sourcingRequestId: sourcingRequest._id,
    buyerCompanyId: sourcingRequest.buyerCompanyId,
    assignedArtisanId: sourcingRequest.assignedArtisanId,
    issuedByUserId: new mongoose.Types.ObjectId(actor.userId),
    status: QuoteStatus.DRAFT,
    currency,
    subtotalMinor,
    shippingMinor: input.shippingMinor,
    taxMinor: input.taxMinor,
    dutiesIncluded: input.dutiesIncluded,
    totalMinor,
    depositPercent: input.depositPercent ?? env.DEFAULT_DEPOSIT_PERCENT,
    expiresAt: input.expiresAt,
    terms: input.terms,
    lineItems: builtLineItems,
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "QUOTE_DRAFT_CREATED",
    entityType: "Quote",
    entityId: quote._id.toString(),
    metadata: { sourcingRequestId, totalMinor, currency },
    requestId,
  });

  return quote.toObject();
}

export async function listQuotes(
  actor: AuthenticatedUser,
  query: { page: number; limit: number; sourcingRequestId?: string; status?: string },
) {
  const filter: Record<string, unknown> = {};
  if (query.sourcingRequestId) {
    filter.sourcingRequestId = new mongoose.Types.ObjectId(query.sourcingRequestId);
  }
  if (query.status) {
    filter.status = query.status;
  }

  if (actor.role === UserRole.BUYER) {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!company) {
      return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
    }
    filter.buyerCompanyId = company._id;
    if (!query.status) {
      filter.status = { $ne: QuoteStatus.DRAFT };
    }
  } else if (actor.role !== UserRole.ADMIN) {
    throw AppError.forbidden();
  }

  const [items, total] = await Promise.all([
    QuoteModel.find(filter)
      .populate("assignedArtisanId", "businessName location")
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    QuoteModel.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getQuoteById(actor: AuthenticatedUser, quoteId: string) {
  const quote = await QuoteModel.findById(quoteId)
    .populate("assignedArtisanId", "businessName location")
    .lean();
  if (!quote) {
    throw AppError.notFound("Quote");
  }

  if (actor.role === UserRole.BUYER) {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!company || !quote.buyerCompanyId.equals(company._id)) {
      throw AppError.forbidden("You cannot view another company's quote");
    }
  } else if (actor.role !== UserRole.ADMIN) {
    throw AppError.forbidden();
  }

  return quote;
}

export async function submitQuoteToBuyer(
  actor: AuthenticatedUser,
  quoteId: string,
  requestId?: string,
) {
  const quote = await QuoteModel.findById(quoteId);
  if (!quote) {
    throw AppError.notFound("Quote");
  }
  if (quote.status !== QuoteStatus.DRAFT) {
    throw AppError.badRequest(`Only DRAFT quotes can be submitted (current: ${quote.status})`);
  }
  if (quote.expiresAt.getTime() <= Date.now()) {
    quote.status = QuoteStatus.EXPIRED;
    await quote.save();
    throw AppError.badRequest("Cannot submit an expired quote");
  }

  const stripeCustomer = await ensureStripeCustomerForCompany(
    quote.buyerCompanyId.toString(),
  );

  const syncResult = await createAndFinalizeStripeQuote({
    stripeCustomerId: stripeCustomer.stripeCustomerId,
    currency: quote.currency,
    expiresAt: quote.expiresAt,
    terms: quote.terms,
    quoteId: quote._id.toString(),
    sourcingRequestId: quote.sourcingRequestId.toString(),
    buyerCompanyId: quote.buyerCompanyId.toString(),
    lineItems: quote.lineItems.map((li) => ({
      description: li.description,
      quantity: li.quantity,
      unitAmountMinor: li.unitAmountMinor,
    })),
    shippingMinor: quote.shippingMinor,
    taxMinor: quote.taxMinor,
  });

  quote.stripeQuoteId = syncResult.stripeQuoteId;
  quote.stripeQuoteStatus = syncResult.stripeQuoteStatus;
  quote.stripeSyncFallbackReason = syncResult.fallbackReason;
  quote.status = QuoteStatus.PENDING;
  await quote.save();

  await SourcingRequestModel.findByIdAndUpdate(quote.sourcingRequestId, {
    $set: { status: SourcingRequestStatus.QUOTED },
  });

  const company = await CompanyModel.findById(quote.buyerCompanyId).lean();
  if (company) {
    await createNotification({
      recipientUserId: company.ownerUserId.toString(),
      type: "QUOTE_SUBMITTED",
      title: "New Commercial Quote Ready",
      body: `A formal quote for ${quote.currency} ${(quote.totalMinor / 100).toFixed(2)} is ready for your review.`,
      metadata: { quoteId: quote._id.toString() },
      sendEmail: true,
    });
  }

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "QUOTE_SUBMITTED",
    entityType: "Quote",
    entityId: quote._id.toString(),
    metadata: {
      stripeQuoteId: quote.stripeQuoteId,
      fallbackReason: quote.stripeSyncFallbackReason,
    },
    requestId,
  });

  return quote.toObject();
}

export async function acceptQuote(
  actor: AuthenticatedUser,
  quoteId: string,
  requestId?: string,
) {
  const quote = await QuoteModel.findById(quoteId);
  if (!quote) {
    throw AppError.notFound("Quote");
  }

  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company || !quote.buyerCompanyId.equals(company._id)) {
    throw AppError.forbidden("You can only accept quotes belonging to your company");
  }

  if (quote.status === QuoteStatus.ACCEPTED) {
    const existingOrder = await OrderModel.findOne({ quoteId: quote._id }).lean();
    if (existingOrder) {
      return { quote: quote.toObject(), order: existingOrder };
    }
  }

  if (quote.status !== QuoteStatus.PENDING) {
    throw AppError.badRequest(`Quote cannot be accepted from status ${quote.status}`);
  }

  if (quote.expiresAt.getTime() <= Date.now()) {
    quote.status = QuoteStatus.EXPIRED;
    await quote.save();
    throw AppError.badRequest("Quote has expired and cannot be accepted");
  }

  // Verify through Stripe Quotes API if a Stripe Quote ID was created
  const stripeAcceptance = await acceptStripeQuoteIfPresent(quote.stripeQuoteId ?? null);
  if (!stripeAcceptance.verified) {
    throw AppError.stripeError("Stripe Quote acceptance could not be verified");
  }

  quote.status = QuoteStatus.ACCEPTED;
  quote.stripeQuoteStatus = stripeAcceptance.status ?? quote.stripeQuoteStatus;
  quote.acceptedAt = new Date();
  await quote.save();

  await SourcingRequestModel.findByIdAndUpdate(quote.sourcingRequestId, {
    $set: { status: SourcingRequestStatus.ACCEPTED },
  });

  const defaultAddress = await AddressModel.findOne({
    companyId: company._id,
  })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  const depositAmountMinor = calculateDepositMinor(
    quote.totalMinor,
    quote.depositPercent,
  );
  const orderNumber = `GC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const order = await OrderModel.create({
    quoteId: quote._id,
    sourcingRequestId: quote.sourcingRequestId,
    buyerCompanyId: quote.buyerCompanyId,
    artisanProfileId: quote.assignedArtisanId,
    orderNumber,
    currency: quote.currency,
    subtotalMinor: quote.subtotalMinor,
    shippingMinor: quote.shippingMinor,
    taxMinor: quote.taxMinor,
    totalMinor: quote.totalMinor,
    depositAmountMinor,
    amountPaidMinor: 0,
    depositPaid: false,
    status: OrderStatus.AWAITING_DEPOSIT,
    shippingAddressSnapshot: defaultAddress ?? {
      companyName: company.name,
      country: company.country,
    },
    quoteSnapshot: {
      quoteId: quote._id.toString(),
      stripeQuoteId: quote.stripeQuoteId,
      terms: quote.terms,
      dutiesIncluded: quote.dutiesIncluded,
      depositPercent: quote.depositPercent,
      acceptedAt: quote.acceptedAt,
    },
    items: quote.lineItems.map((li) => ({
      productId: li.productId,
      description: li.description,
      quantity: li.quantity,
      unitAmountMinor: li.unitAmountMinor,
      lineTotalMinor: li.lineTotalMinor,
      customizationSnapshot: li.productSnapshot,
    })),
    statusHistory: [
      {
        fromStatus: OrderStatus.QUOTE_ACCEPTED,
        toStatus: OrderStatus.AWAITING_DEPOSIT,
        actorUserId: new mongoose.Types.ObjectId(actor.userId),
        reason: "Quote accepted by buyer; awaiting deposit payment",
        changedAt: new Date(),
      },
    ],
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "QUOTE_ACCEPTED_ORDER_CREATED",
    entityType: "Order",
    entityId: order._id.toString(),
    metadata: {
      quoteId: quote._id.toString(),
      orderNumber: order.orderNumber,
      totalMinor: order.totalMinor,
      depositAmountMinor: order.depositAmountMinor,
    },
    requestId,
  });

  return { quote: quote.toObject(), order: order.toObject() };
}

export async function declineQuote(
  actor: AuthenticatedUser,
  quoteId: string,
  reason?: string,
  requestId?: string,
) {
  const quote = await QuoteModel.findById(quoteId);
  if (!quote) {
    throw AppError.notFound("Quote");
  }

  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company || !quote.buyerCompanyId.equals(company._id)) {
    throw AppError.forbidden("You can only decline quotes belonging to your company");
  }

  if (quote.status !== QuoteStatus.PENDING && quote.status !== QuoteStatus.DRAFT) {
    throw AppError.badRequest(`Quote cannot be declined from status ${quote.status}`);
  }

  await cancelStripeQuoteIfPresent(quote.stripeQuoteId ?? null);

  quote.status = QuoteStatus.DECLINED;
  quote.stripeQuoteStatus = quote.stripeQuoteId ? "canceled" : null;
  quote.declinedAt = new Date();
  await quote.save();

  await SourcingRequestModel.findByIdAndUpdate(quote.sourcingRequestId, {
    $set: { status: SourcingRequestStatus.DECLINED },
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "QUOTE_DECLINED",
    entityType: "Quote",
    entityId: quote._id.toString(),
    metadata: { reason: reason ?? "" },
    requestId,
  });

  return quote.toObject();
}
