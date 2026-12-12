import mongoose, { Schema, type InferSchemaType } from "mongoose";
import {
  InvoiceType,
  PaymentStatus,
  PaymentType,
  PlanCode,
  UsageActionType,
} from "../common/constants/enums.ts";

const planConfigSchema = new Schema(
  {
    code: {
      type: String,
      enum: Object.values(PlanCode),
      required: true,
      unique: true,
    },
    name: { type: String, required: true },
    monthlyAmountMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true, default: "USD" },
    stripeProductId: { type: String, default: "" },
    stripePriceId: { type: String, default: "" },
    sampleAllowance: { type: Number, required: true, min: 0 },
    revisionAllowance: { type: Number, required: true, min: 0 },
    inspectionAllowance: { type: Number, required: true, min: 0 },
    overageSampleMinor: { type: Number, default: 2500, min: 0 },
    overageRevisionMinor: { type: Number, default: 1500, min: 0 },
    overageInspectionMinor: { type: Number, default: 7500, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type PlanConfigDoc = InferSchemaType<typeof planConfigSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const PlanConfigModel = mongoose.model("PlanConfig", planConfigSchema);

const stripeCustomerSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, unique: true },
    stripeCustomerId: { type: String, required: true, unique: true },
    livemode: { type: Boolean, default: false },
    testClockId: { type: String, default: null },
  },
  { timestamps: true },
);

export type StripeCustomerDoc = InferSchemaType<typeof stripeCustomerSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const StripeCustomerModel = mongoose.model("StripeCustomer", stripeCustomerSchema);

const subscriptionSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    stripeSubscriptionId: { type: String, required: true, unique: true },
    stripeCustomerId: { type: String, required: true, index: true },
    stripePriceId: { type: String, required: true },
    planCode: {
      type: String,
      enum: Object.values(PlanCode),
      required: true,
    },
    status: { type: String, required: true, index: true },
    currentPeriodStart: { type: Date, required: true },
    currentPeriodEnd: { type: Date, required: true },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    canceledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type SubscriptionDoc = InferSchemaType<typeof subscriptionSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const SubscriptionModel = mongoose.model("Subscription", subscriptionSchema);

const subscriptionScheduleSchema = new Schema(
  {
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
      index: true,
    },
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    stripeScheduleId: { type: String, required: true, unique: true },
    status: { type: String, required: true, index: true },
    phasesSnapshot: { type: Schema.Types.Mixed, default: [] },
    releasedAt: { type: Date, default: null },
    canceledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type SubscriptionScheduleDoc = InferSchemaType<typeof subscriptionScheduleSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const SubscriptionScheduleModel = mongoose.model(
  "SubscriptionSchedule",
  subscriptionScheduleSchema,
);

const usageEventSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
      index: true,
    },
    actionType: {
      type: String,
      enum: Object.values(UsageActionType),
      required: true,
      index: true,
    },
    quantity: { type: Number, required: true, min: 1 },
    eventTimestamp: { type: Date, required: true, default: Date.now, index: true },
    idempotencyKey: { type: String, required: true, unique: true },
    includedInAllowance: { type: Number, default: 0, min: 0 },
    billableQuantity: { type: Number, default: 0, min: 0 },
    stripeMeterEventName: { type: String, default: null },
    stripeMeterEventIdentifier: { type: String, default: null },
    unitOverageAmountMinor: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "USD", uppercase: true },
    status: {
      type: String,
      enum: ["RECORDED", "METERED", "FAILED"],
      default: "RECORDED",
      index: true,
    },
    errorMessage: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

export type UsageEventDoc = InferSchemaType<typeof usageEventSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const UsageEventModel = mongoose.model("UsageEvent", usageEventSchema);

const creditGrantSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    stripeCreditGrantId: { type: String, default: undefined },
    amountMinor: { type: Number, required: true, min: 1 },
    remainingAmountMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true, default: "USD" },
    category: { type: String, enum: ["promotional", "paid"], default: "promotional" },
    name: { type: String, required: true, trim: true },
    effectiveAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["ACTIVE", "EXPIRED", "VOIDED"],
      default: "ACTIVE",
      index: true,
    },
    stripeApplied: { type: Boolean, default: false },
    fallbackReason: { type: String, default: null },
    grantedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    voidedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

creditGrantSchema.index({ stripeCreditGrantId: 1 }, { unique: true, sparse: true });

export type CreditGrantDoc = InferSchemaType<typeof creditGrantSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const CreditGrantModel = mongoose.model("CreditGrant", creditGrantSchema);

const paymentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    stripeCheckoutSessionId: { type: String, default: undefined },
    stripePaymentIntentId: { type: String, default: null, index: true },
    amountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, uppercase: true },
    type: {
      type: String,
      enum: Object.values(PaymentType),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(PaymentStatus),
      default: PaymentStatus.PENDING,
      index: true,
    },
    idempotencyKey: { type: String, default: undefined },
    checkoutUrl: { type: String, default: null },
    failureReason: { type: String, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

paymentSchema.index({ stripeCheckoutSessionId: 1 }, { unique: true, sparse: true });
paymentSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export type PaymentDoc = InferSchemaType<typeof paymentSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const PaymentModel = mongoose.model("Payment", paymentSchema);

const invoiceSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null, index: true },
    milestoneId: { type: Schema.Types.ObjectId, ref: "Milestone", default: null },
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    stripeInvoiceId: { type: String, required: true, unique: true },
    amountMinor: { type: Number, required: true, min: 0 },
    amountPaidMinor: { type: Number, default: 0, min: 0 },
    currency: { type: String, required: true, uppercase: true },
    status: {
      type: String,
      enum: ["draft", "open", "paid", "void", "uncollectible"],
      default: "open",
      index: true,
    },
    hostedInvoiceUrl: { type: String, default: null },
    invoicePdfUrl: { type: String, default: null },
    dueDate: { type: Date, default: null },
    invoiceType: {
      type: String,
      enum: Object.values(InvoiceType),
      required: true,
    },
    idempotencyKey: { type: String, default: undefined },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

invoiceSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export type InvoiceDoc = InferSchemaType<typeof invoiceSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const InvoiceModel = mongoose.model("Invoice", invoiceSchema);
