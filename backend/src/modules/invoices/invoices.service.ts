import mongoose from "mongoose";
import {
  InvoiceType,
  OrderStatus,
  PaymentStatus,
  PaymentType,
  UserRole,
} from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { buildPaginationMeta } from "../../common/pagination/pagination.ts";
import { generateIdempotencyKey } from "../../common/utils/idempotency.ts";
import { getStripeClient } from "../../config/stripe.ts";
import {
  CompanyModel,
  InvoiceModel,
  MilestoneModel,
  OrderModel,
  PaymentModel,
} from "../../models/index.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { createNotification } from "../notifications/notifications.service.ts";
import { ensureStripeCustomerForCompany } from "../subscriptions/stripe-customer.service.ts";

export async function createOrderInvoice(
  actor: AuthenticatedUser,
  orderId: string,
  input: {
    invoiceType: "MILESTONE" | "FINAL";
    milestoneId?: string;
    amountMinor?: number;
    description?: string;
    daysUntilDue: number;
    idempotencyKey?: string;
  },
  requestId?: string,
) {
  const order = await OrderModel.findById(orderId);
  if (!order) {
    throw AppError.notFound("Order");
  }

  const succeededPayments = await PaymentModel.find({
    orderId: order._id,
    status: PaymentStatus.SUCCEEDED,
  }).lean();
  const paidMinor = succeededPayments.reduce((s, p) => s + p.amountMinor, 0);
  const outstandingBalanceMinor = Math.max(0, order.totalMinor - paidMinor);

  if (outstandingBalanceMinor <= 0) {
    throw AppError.unprocessable("Order balance is already paid in full");
  }

  const openInvoices = await InvoiceModel.find({
    orderId: order._id,
    status: { $in: ["draft", "open"] },
  }).lean();
  const pendingInvoicedMinor = openInvoices.reduce(
    (s, inv) => s + Math.max(0, inv.amountMinor - inv.amountPaidMinor),
    0,
  );
  const availableToInvoiceMinor = Math.max(0, outstandingBalanceMinor - pendingInvoicedMinor);

  let amountMinor = input.amountMinor;
  if (!amountMinor) {
    if (input.milestoneId) {
      const milestone = await MilestoneModel.findOne({
        _id: new mongoose.Types.ObjectId(input.milestoneId),
        orderId: order._id,
      }).lean();
      if (!milestone) throw AppError.notFound("Milestone");
      amountMinor = milestone.amountMinor > 0 ? milestone.amountMinor : availableToInvoiceMinor;
    } else {
      amountMinor = availableToInvoiceMinor;
    }
  }

  if (amountMinor <= 0) {
    throw AppError.unprocessable("No remaining un-invoiced balance available on this order");
  }

  if (amountMinor > availableToInvoiceMinor) {
    throw AppError.unprocessable(
      `Invoice amount (${amountMinor}) exceeds remaining un-invoiced balance (${availableToInvoiceMinor})`,
    );
  }

  const idempotencyKey =
    input.idempotencyKey ??
    generateIdempotencyKey("inv", [
      order._id.toString(),
      input.invoiceType,
      input.milestoneId ?? "none",
      String(amountMinor),
    ]);

  const existing = await InvoiceModel.findOne({ idempotencyKey }).lean();
  if (existing) {
    return { invoice: existing, deduplicated: true };
  }

  const stripeCustomer = await ensureStripeCustomerForCompany(
    order.buyerCompanyId.toString(),
  );
  const stripe = getStripeClient();

  const description =
    input.description ??
    `Artisan Atlas ${input.invoiceType} invoice for Order ${order.orderNumber}`;

  const draftInvoice = await stripe.invoices.create(
    {
      customer: stripeCustomer.stripeCustomerId,
      collection_method: "send_invoice",
      days_until_due: input.daysUntilDue,
      currency: order.currency.toLowerCase(),
      auto_advance: true,
      description,
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        companyId: order.buyerCompanyId.toString(),
        milestoneId: input.milestoneId ?? "",
        invoiceType: input.invoiceType,
      },
    },
    { idempotencyKey: `${idempotencyKey}_create` },
  );

  await stripe.invoiceItems.create(
    {
      customer: stripeCustomer.stripeCustomerId,
      invoice: draftInvoice.id,
      amount: amountMinor,
      currency: order.currency.toLowerCase(),
      description,
    },
    { idempotencyKey: `${idempotencyKey}_item` },
  );

  const finalized = await stripe.invoices.finalizeInvoice(draftInvoice.id);
  try {
    await stripe.invoices.sendInvoice(finalized.id);
  } catch {
    // In test mode sendInvoice can be optional if customer email settings vary; finalized invoice still hosts URL
  }

  const saved = await InvoiceModel.create({
    orderId: order._id,
    milestoneId: input.milestoneId ? new mongoose.Types.ObjectId(input.milestoneId) : null,
    companyId: order.buyerCompanyId,
    stripeInvoiceId: finalized.id,
    amountMinor,
    amountPaidMinor: finalized.amount_paid ?? 0,
    currency: order.currency,
    status: (finalized.status ?? "open") as "draft" | "open" | "paid" | "void" | "uncollectible",
    hostedInvoiceUrl: finalized.hosted_invoice_url ?? null,
    invoicePdfUrl: finalized.invoice_pdf ?? null,
    dueDate: finalized.due_date ? new Date(finalized.due_date * 1000) : null,
    invoiceType: input.invoiceType as InvoiceType,
    idempotencyKey,
  });

  if (
    input.invoiceType === InvoiceType.FINAL &&
    (order.status === OrderStatus.QUALITY_CHECK || order.status === OrderStatus.IN_PRODUCTION)
  ) {
    const prev = order.status;
    order.status = OrderStatus.AWAITING_FINAL_PAYMENT;
    order.statusHistory.push({
      fromStatus: prev,
      toStatus: OrderStatus.AWAITING_FINAL_PAYMENT,
      actorUserId: new mongoose.Types.ObjectId(actor.userId),
      reason: `Final Stripe invoice ${finalized.id} issued`,
      changedAt: new Date(),
    });
    await order.save();
  }

  const company = await CompanyModel.findById(order.buyerCompanyId).lean();
  if (company) {
    await createNotification({
      recipientUserId: company.ownerUserId.toString(),
      type: "INVOICE_ISSUED",
      title: `New Invoice for Order ${order.orderNumber}`,
      body: `An invoice for ${order.currency} ${(amountMinor / 100).toFixed(2)} has been issued. Pay online via Stripe Hosted Invoice.`,
      metadata: {
        orderId: order._id.toString(),
        invoiceId: saved._id.toString(),
        hostedInvoiceUrl: saved.hostedInvoiceUrl,
      },
      sendEmail: true,
    });
  }

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "INVOICE_ISSUED",
    entityType: "Invoice",
    entityId: saved._id.toString(),
    metadata: {
      orderId: order._id.toString(),
      stripeInvoiceId: finalized.id,
      amountMinor,
    },
    requestId,
  });

  return { invoice: saved.toObject(), deduplicated: false };
}

export async function listInvoices(
  actor: AuthenticatedUser,
  query: { page: number; limit: number; orderId?: string },
) {
  const filter: Record<string, unknown> = {};
  if (query.orderId) {
    filter.orderId = new mongoose.Types.ObjectId(query.orderId);
  }
  if (actor.role === UserRole.BUYER) {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!company) {
      return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
    }
    filter.companyId = company._id;
  } else if (actor.role !== UserRole.ADMIN) {
    throw AppError.forbidden();
  }

  const [items, total] = await Promise.all([
    InvoiceModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    InvoiceModel.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getInvoiceById(actor: AuthenticatedUser, invoiceId: string) {
  const invoice = await InvoiceModel.findById(invoiceId).lean();
  if (!invoice) {
    throw AppError.notFound("Invoice");
  }

  if (actor.role === UserRole.BUYER) {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!company || !invoice.companyId.equals(company._id)) {
      throw AppError.forbidden("You cannot view another company's invoice");
    }
  } else if (actor.role !== UserRole.ADMIN) {
    throw AppError.forbidden();
  }

  return invoice;
}

export async function markStripeInvoicePaid(params: {
  stripeInvoiceId: string;
  amountPaidMinor: number;
  hostedInvoiceUrl?: string | null;
  invoicePdfUrl?: string | null;
}) {
  const invoice = await InvoiceModel.findOne({
    stripeInvoiceId: params.stripeInvoiceId,
  });
  if (!invoice) {
    return;
  }

  if (invoice.status === "paid") {
    return;
  }

  invoice.status = "paid";
  invoice.amountPaidMinor = params.amountPaidMinor || invoice.amountMinor;
  invoice.hostedInvoiceUrl = params.hostedInvoiceUrl ?? invoice.hostedInvoiceUrl;
  invoice.invoicePdfUrl = params.invoicePdfUrl ?? invoice.invoicePdfUrl;
  invoice.paidAt = new Date();
  await invoice.save();

  if (!invoice.orderId) {
    return;
  }

  const order = await OrderModel.findById(invoice.orderId);
  if (!order) {
    return;
  }

  const paymentKey = `stripe_inv_paid_${invoice.stripeInvoiceId}`;
  const existingPayment = await PaymentModel.findOne({ idempotencyKey: paymentKey }).lean();
  if (!existingPayment) {
    await PaymentModel.create({
      orderId: order._id,
      companyId: order.buyerCompanyId,
      amountMinor: invoice.amountPaidMinor,
      currency: invoice.currency,
      type:
        invoice.invoiceType === InvoiceType.MILESTONE
          ? PaymentType.MILESTONE
          : PaymentType.FINAL,
      status: PaymentStatus.SUCCEEDED,
      idempotencyKey: paymentKey,
      paidAt: new Date(),
    });
  }

  const succeededPayments = await PaymentModel.find({
    orderId: order._id,
    status: PaymentStatus.SUCCEEDED,
  }).lean();
  order.amountPaidMinor = succeededPayments.reduce((sum, p) => sum + p.amountMinor, 0);

  if (
    order.amountPaidMinor >= order.totalMinor &&
    (order.status === OrderStatus.AWAITING_FINAL_PAYMENT ||
      order.status === OrderStatus.QUALITY_CHECK ||
      order.status === OrderStatus.IN_PRODUCTION ||
      order.status === OrderStatus.CONFIRMED)
  ) {
    const prev = order.status;
    order.status = OrderStatus.READY_TO_SHIP;
    order.statusHistory.push({
      fromStatus: prev,
      toStatus: OrderStatus.READY_TO_SHIP,
      actorUserId: null,
      reason: `Invoice ${invoice.stripeInvoiceId} paid; order paid in full`,
      changedAt: new Date(),
    });
  }
  await order.save();

  await recordAuditLog({
    actorUserId: null,
    actorRole: "STRIPE_WEBHOOK",
    action: "INVOICE_PAID",
    entityType: "Order",
    entityId: order._id.toString(),
    metadata: {
      invoiceId: invoice._id.toString(),
      stripeInvoiceId: invoice.stripeInvoiceId,
      amountPaidMinor: order.amountPaidMinor,
    },
  });
}
