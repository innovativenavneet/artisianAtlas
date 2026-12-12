import type { Request, Response } from "express";
import { Router } from "express";
import type Stripe from "stripe";
import { PaymentStatus } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { env } from "../../config/env.ts";
import { logger } from "../../config/logger.ts";
import { getStripeClient } from "../../config/stripe.ts";
import {
  InvoiceModel,
  PaymentModel,
  SubscriptionScheduleModel,
  WebhookEventModel,
} from "../../models/index.ts";
import { markStripeInvoicePaid } from "../invoices/invoices.service.ts";
import { markDepositPaymentSucceeded } from "../payments/payments.service.ts";
import { syncSubscriptionFromStripe } from "../subscriptions/subscriptions.service.ts";

function redactWebhookPayload(event: Stripe.Event): Record<string, unknown> {
  const obj = event.data.object as unknown as Record<string, unknown>;
  return {
    id: event.id,
    type: event.type,
    livemode: event.livemode,
    created: event.created,
    objectId: obj?.id ?? null,
    objectType: obj?.object ?? null,
  };
}

export async function processVerifiedStripeEvent(event: Stripe.Event): Promise<{
  status: "processed" | "deduplicated";
}> {
  // Atomic claim via unique index on stripeEventId
  let record;
  try {
    record = await WebhookEventModel.create({
      stripeEventId: event.id,
      eventType: event.type,
      payloadRedacted: redactWebhookPayload(event),
      processingStatus: "PROCESSING",
      attempts: 1,
    });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: unknown }).code === 11000
    ) {
      const existing = await WebhookEventModel.findOne({ stripeEventId: event.id });
      if (existing?.processingStatus === "PROCESSED") {
        return { status: "deduplicated" };
      }
      if (existing?.processingStatus === "PROCESSING") {
        return { status: "deduplicated" };
      }
      // Retry previously FAILED event atomically
      const reclaimed = await WebhookEventModel.findOneAndUpdate(
        { stripeEventId: event.id, processingStatus: "FAILED" },
        {
          $set: { processingStatus: "PROCESSING", error: null },
          $inc: { attempts: 1 },
        },
        { new: true },
      );
      if (!reclaimed) {
        return { status: "deduplicated" };
      }
      record = reclaimed;
    } else {
      throw err;
    }
  }

  try {
    const stripe = getStripeClient();

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          const subId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const fullSub = await stripe.subscriptions.retrieve(subId);
          await syncSubscriptionFromStripe(fullSub);
        } else if (
          session.mode === "payment" &&
          session.metadata?.orderId &&
          (event.type === "checkout.session.async_payment_succeeded" ||
            session.payment_status === "paid")
        ) {
          await markDepositPaymentSucceeded({
            orderId: session.metadata.orderId,
            paymentId: session.metadata.paymentId,
            stripeCheckoutSessionId: session.id,
            stripePaymentIntentId:
              typeof session.payment_intent === "string"
                ? session.payment_intent
                : (session.payment_intent?.id ?? null),
          });
        }
        break;
      }

      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.id) {
          await PaymentModel.updateOne(
            { stripeCheckoutSessionId: session.id },
            {
              $set: {
                status: PaymentStatus.FAILED,
                failureReason: "Async Checkout payment failed",
              },
            },
          );
        }
        break;
      }

      case "payment_intent.succeeded": {
        const pi = event.data.object as Stripe.PaymentIntent;
        if (pi.metadata?.orderId) {
          await markDepositPaymentSucceeded({
            orderId: pi.metadata.orderId,
            paymentId: pi.metadata.paymentId,
            stripePaymentIntentId: pi.id,
          });
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        await PaymentModel.updateOne(
          { stripePaymentIntentId: pi.id },
          {
            $set: {
              status: PaymentStatus.FAILED,
              failureReason: pi.last_payment_error?.message ?? "Payment intent failed",
            },
          },
        );
        break;
      }

      case "invoice.created":
      case "invoice.finalized": {
        const inv = event.data.object as Stripe.Invoice;
        await InvoiceModel.updateOne(
          { stripeInvoiceId: inv.id },
          {
            $set: {
              status: inv.status ?? "open",
              hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
              invoicePdfUrl: inv.invoice_pdf ?? null,
            },
          },
        );
        break;
      }

      case "invoice.paid": {
        const inv = event.data.object as Stripe.Invoice;
        await markStripeInvoicePaid({
          stripeInvoiceId: inv.id,
          amountPaidMinor: inv.amount_paid ?? 0,
          hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
          invoicePdfUrl: inv.invoice_pdf ?? null,
        });
        const subRef = inv.parent?.subscription_details?.subscription;
        if (subRef) {
          const subId = typeof subRef === "string" ? subRef : subRef.id;
          const fullSub = await stripe.subscriptions.retrieve(subId);
          await syncSubscriptionFromStripe(fullSub);
        }
        break;
      }

      case "invoice.payment_failed": {
        const inv = event.data.object as Stripe.Invoice;
        await InvoiceModel.updateOne(
          { stripeInvoiceId: inv.id },
          { $set: { status: inv.status ?? "open" } },
        );
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await syncSubscriptionFromStripe(sub);
        break;
      }

      case "subscription_schedule.created":
      case "subscription_schedule.updated":
      case "subscription_schedule.completed":
      case "subscription_schedule.released":
      case "subscription_schedule.canceled": {
        const schedule = event.data.object as Stripe.SubscriptionSchedule;
        await SubscriptionScheduleModel.updateOne(
          { stripeScheduleId: schedule.id },
          {
            $set: {
              status: schedule.status,
              releasedAt: schedule.released_at
                ? new Date(schedule.released_at * 1000)
                : null,
              canceledAt: schedule.canceled_at
                ? new Date(schedule.canceled_at * 1000)
                : null,
            },
          },
        );
        break;
      }

      default:
        logger.debug({ eventType: event.type }, "Unhandled Stripe webhook event type");
    }

    record.processingStatus = "PROCESSED";
    record.processedAt = new Date();
    await record.save();

    return { status: "processed" };
  } catch (error) {
    record.processingStatus = "FAILED";
    record.error = error instanceof Error ? error.message : "Webhook processing error";
    await record.save();
    throw error;
  }
}

export const webhooksRouter = Router();

webhooksRouter.post("/stripe", async (req: Request, res: Response) => {
  const signature = req.header("stripe-signature");
  if (!signature) {
    throw AppError.badRequest("Missing Stripe-Signature header");
  }
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw AppError.badRequest(
      "STRIPE_WEBHOOK_SECRET is not configured on the server",
    );
  }
  const rawBody = Buffer.isBuffer(req.body) ? req.body : req.rawBody;
  if (!rawBody) {
    throw AppError.badRequest("Raw request body is required for Stripe webhook verification");
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    throw AppError.badRequest(
      `Invalid Stripe webhook signature: ${error instanceof Error ? error.message : "verification failed"}`,
    );
  }

  const result = await processVerifiedStripeEvent(event);
  res.status(200).json({
    data: {
      received: true,
      eventId: event.id,
      status: result.status,
    },
    meta: {},
  });
});
