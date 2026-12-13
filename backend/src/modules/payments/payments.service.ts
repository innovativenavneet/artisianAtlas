import {
  OrderStatus,
  PaymentStatus,
  PaymentType,
  QuoteStatus,
  UserRole,
} from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { generateIdempotencyKey } from "../../common/utils/idempotency.ts";
import { env } from "../../config/env.ts";
import { getStripeClient } from "../../config/stripe.ts";
import {
  CompanyModel,
  OrderModel,
  PaymentModel,
  QuoteModel,
} from "../../models/index.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { createNotification } from "../notifications/notifications.service.ts";
import { assertOrderAccess } from "../orders/orders.service.ts";
import { ensureStripeCustomerForCompany } from "../subscriptions/stripe-customer.service.ts";

export async function createDepositCheckoutSession(
  actor: AuthenticatedUser,
  orderId: string,
  input: { successUrl?: string; cancelUrl?: string },
  requestId?: string,
) {
  const order = await assertOrderAccess(actor, orderId);
  if (actor.role !== UserRole.BUYER) {
    throw AppError.forbidden("Only the buyer company can initiate deposit checkout");
  }

  if (order.depositPaid) {
    throw AppError.conflict("Deposit has already been paid for this order");
  }

  const quote = await QuoteModel.findById(order.quoteId).lean();
  if (!quote || quote.status !== QuoteStatus.ACCEPTED) {
    throw AppError.unprocessable("Order quote is not in ACCEPTED state");
  }

  const existingPending = await PaymentModel.findOne({
    orderId: order._id,
    type: PaymentType.DEPOSIT,
    status: { $in: [PaymentStatus.PENDING, PaymentStatus.PROCESSING] },
  }).lean();

  if (existingPending?.stripeCheckoutSessionId && existingPending.checkoutUrl) {
    return {
      paymentId: existingPending._id.toString(),
      sessionId: existingPending.stripeCheckoutSessionId,
      url: existingPending.checkoutUrl,
      amountMinor: existingPending.amountMinor,
      currency: existingPending.currency,
      reused: true,
    };
  }

  const stripeCustomer = await ensureStripeCustomerForCompany(
    order.buyerCompanyId.toString(),
  );
  const idempotencyKey = generateIdempotencyKey("dep", [
    order._id.toString(),
    String(order.depositAmountMinor),
  ]);

  const payment = await PaymentModel.create({
    orderId: order._id,
    companyId: order.buyerCompanyId,
    amountMinor: order.depositAmountMinor,
    currency: order.currency,
    type: PaymentType.DEPOSIT,
    status: PaymentStatus.PENDING,
    idempotencyKey,
  });

  const stripe = getStripeClient();
  const successUrl =
    input.successUrl ??
    `${env.FRONTEND_URL}/orders/${order._id.toString()}?deposit=success&session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl =
    input.cancelUrl ?? `${env.FRONTEND_URL}/orders/${order._id.toString()}?deposit=cancelled`;

  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer: stripeCustomer.stripeCustomerId,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: order.currency.toLowerCase(),
              unit_amount: order.depositAmountMinor,
              product_data: {
                name: `Deposit for Order ${order.orderNumber}`,
                description: `${quote.depositPercent}% manufacturing deposit for Artisan Atlas order ${order.orderNumber}`,
              },
            },
          },
        ],
        success_url: successUrl,
        cancel_url: cancelUrl,
        payment_intent_data: {
          metadata: {
            orderId: order._id.toString(),
            paymentId: payment._id.toString(),
            companyId: order.buyerCompanyId.toString(),
            paymentType: PaymentType.DEPOSIT,
          },
        },
        metadata: {
          orderId: order._id.toString(),
          paymentId: payment._id.toString(),
          companyId: order.buyerCompanyId.toString(),
          paymentType: PaymentType.DEPOSIT,
        },
      },
      { idempotencyKey },
    );

    payment.stripeCheckoutSessionId = session.id;
    payment.checkoutUrl = session.url ?? null;
    if (typeof session.payment_intent === "string") {
      payment.stripePaymentIntentId = session.payment_intent;
    }
    await payment.save();

    await recordAuditLog({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: "DEPOSIT_CHECKOUT_CREATED",
      entityType: "Payment",
      entityId: payment._id.toString(),
      metadata: {
        orderId: order._id.toString(),
        stripeCheckoutSessionId: session.id,
        amountMinor: order.depositAmountMinor,
        currency: order.currency,
      },
      requestId,
    });

    return {
      paymentId: payment._id.toString(),
      sessionId: session.id,
      url: session.url,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      reused: false,
    };
  } catch (error) {
    payment.status = PaymentStatus.FAILED;
    payment.failureReason =
      error instanceof Error ? error.message : "Stripe Checkout creation failed";
    await payment.save();
    throw AppError.stripeError("Failed to create Stripe deposit Checkout Session", {
      cause: payment.failureReason,
    });
  }
}

export async function markDepositPaymentSucceeded(params: {
  orderId: string;
  paymentId?: string;
  stripeCheckoutSessionId?: string;
  stripePaymentIntentId?: string | null;
}) {
  const order = await OrderModel.findById(params.orderId);
  if (!order) {
    throw AppError.notFound("Order");
  }

  let payment = params.paymentId
    ? await PaymentModel.findById(params.paymentId)
    : null;
  if (!payment && params.stripeCheckoutSessionId) {
    payment = await PaymentModel.findOne({
      stripeCheckoutSessionId: params.stripeCheckoutSessionId,
    });
  }

  if (!payment) {
    payment = await PaymentModel.create({
      orderId: order._id,
      companyId: order.buyerCompanyId,
      stripeCheckoutSessionId: params.stripeCheckoutSessionId,
      stripePaymentIntentId: params.stripePaymentIntentId ?? null,
      amountMinor: order.depositAmountMinor,
      currency: order.currency,
      type: PaymentType.DEPOSIT,
      status: PaymentStatus.SUCCEEDED,
      paidAt: new Date(),
    });
  } else if (payment.status !== PaymentStatus.SUCCEEDED) {
    payment.status = PaymentStatus.SUCCEEDED;
    if (params.stripePaymentIntentId) {
      payment.stripePaymentIntentId = params.stripePaymentIntentId;
    }
    payment.paidAt = new Date();
    await payment.save();
  } else {
    // Already applied idempotently
    return;
  }

  const succeededPayments = await PaymentModel.find({
    orderId: order._id,
    status: PaymentStatus.SUCCEEDED,
  }).lean();
  const totalPaid = succeededPayments.reduce((sum, p) => sum + p.amountMinor, 0);

  order.amountPaidMinor = totalPaid;
  order.depositPaid = true;

  if (order.status === OrderStatus.AWAITING_DEPOSIT) {
    order.status = OrderStatus.CONFIRMED;
    order.statusHistory.push({
      fromStatus: OrderStatus.AWAITING_DEPOSIT,
      toStatus: OrderStatus.CONFIRMED,
      actorUserId: null,
      reason: "Deposit payment confirmed via Stripe webhook",
      changedAt: new Date(),
    });
  }
  await order.save();

  const company = await CompanyModel.findById(order.buyerCompanyId).lean();
  if (company) {
    await createNotification({
      recipientUserId: company.ownerUserId.toString(),
      type: "DEPOSIT_PAID",
      title: `Deposit Confirmed for ${order.orderNumber}`,
      body: `Your deposit of ${order.currency} ${(payment.amountMinor / 100).toFixed(2)} has been verified. Production is confirmed.`,
      metadata: { orderId: order._id.toString() },
      sendEmail: true,
    });
  }

  await recordAuditLog({
    actorUserId: null,
    actorRole: "STRIPE_WEBHOOK",
    action: "DEPOSIT_PAYMENT_SUCCEEDED",
    entityType: "Order",
    entityId: order._id.toString(),
    metadata: {
      paymentId: payment._id.toString(),
      amountPaidMinor: order.amountPaidMinor,
    },
  });
}

export async function listOrderPayments(actor: AuthenticatedUser, orderId: string) {
  const order = await assertOrderAccess(actor, orderId);
  return PaymentModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean();
}
