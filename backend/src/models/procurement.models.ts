import mongoose, { Schema, type InferSchemaType } from "mongoose";
import {
  MilestoneStatus,
  OrderStatus,
  QuoteStatus,
  ShipmentStatus,
  SourcingRequestStatus,
} from "../common/constants/enums.ts";

const sourcingRequestFileSchema = new Schema(
  {
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    originalName: { type: String, required: true },
    sizeBytes: { type: Number, default: 0 },
  },
  { _id: true },
);

const sourcingRequestSchema = new Schema(
  {
    buyerCompanyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    requesterUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    assignedArtisanId: {
      type: Schema.Types.ObjectId,
      ref: "ArtisanProfile",
      default: null,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    productType: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    dimensions: { type: String, default: "", trim: true },
    materialPreferences: { type: String, default: "", trim: true },
    targetBudgetMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true, default: "USD" },
    destinationCountry: { type: String, required: true, uppercase: true, trim: true },
    status: {
      type: String,
      enum: Object.values(SourcingRequestStatus),
      default: SourcingRequestStatus.OPEN,
      index: true,
    },
    files: { type: [sourcingRequestFileSchema], default: [] },
  },
  { timestamps: true },
);

export type SourcingRequestDoc = InferSchemaType<typeof sourcingRequestSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const SourcingRequestModel = mongoose.model("SourcingRequest", sourcingRequestSchema);

const quoteLineItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitAmountMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true },
    lineTotalMinor: { type: Number, required: true, min: 0 },
    productSnapshot: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: true },
);

const quoteSchema = new Schema(
  {
    sourcingRequestId: {
      type: Schema.Types.ObjectId,
      ref: "SourcingRequest",
      required: true,
      index: true,
    },
    buyerCompanyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    assignedArtisanId: {
      type: Schema.Types.ObjectId,
      ref: "ArtisanProfile",
      default: null,
    },
    issuedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    stripeQuoteId: { type: String, default: null, index: true },
    stripeQuoteStatus: { type: String, default: null },
    stripeSyncFallbackReason: { type: String, default: null },
    status: {
      type: String,
      enum: Object.values(QuoteStatus),
      default: QuoteStatus.DRAFT,
      index: true,
    },
    currency: { type: String, required: true, uppercase: true, default: "USD" },
    subtotalMinor: { type: Number, required: true, min: 0 },
    shippingMinor: { type: Number, default: 0, min: 0 },
    taxMinor: { type: Number, default: 0, min: 0 },
    dutiesIncluded: { type: Boolean, default: false },
    totalMinor: { type: Number, required: true, min: 0 },
    depositPercent: { type: Number, default: 30, min: 1, max: 100 },
    expiresAt: { type: Date, required: true, index: true },
    terms: { type: String, default: "Ex-Works / FOB India; customs duties borne by importer." },
    acceptedAt: { type: Date, default: null },
    declinedAt: { type: Date, default: null },
    lineItems: { type: [quoteLineItemSchema], required: true },
  },
  { timestamps: true },
);

export type QuoteDoc = InferSchemaType<typeof quoteSchema> & { _id: mongoose.Types.ObjectId };
export const QuoteModel = mongoose.model("Quote", quoteSchema);

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    description: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitAmountMinor: { type: Number, required: true, min: 0 },
    lineTotalMinor: { type: Number, required: true, min: 0 },
    customizationSnapshot: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: true },
);

const orderStatusHistorySchema = new Schema(
  {
    fromStatus: { type: String, default: null },
    toStatus: { type: String, required: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reason: { type: String, default: "" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const orderSchema = new Schema(
  {
    quoteId: { type: Schema.Types.ObjectId, ref: "Quote", required: true, unique: true },
    sourcingRequestId: {
      type: Schema.Types.ObjectId,
      ref: "SourcingRequest",
      required: true,
      index: true,
    },
    buyerCompanyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    artisanProfileId: {
      type: Schema.Types.ObjectId,
      ref: "ArtisanProfile",
      default: null,
      index: true,
    },
    orderNumber: { type: String, required: true, unique: true },
    currency: { type: String, required: true, uppercase: true },
    subtotalMinor: { type: Number, required: true, min: 0 },
    shippingMinor: { type: Number, required: true, min: 0 },
    taxMinor: { type: Number, required: true, min: 0 },
    totalMinor: { type: Number, required: true, min: 1 },
    depositAmountMinor: { type: Number, required: true, min: 1 },
    amountPaidMinor: { type: Number, default: 0, min: 0 },
    depositPaid: { type: Boolean, default: false },
    artisanAcceptedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.AWAITING_DEPOSIT,
      index: true,
    },
    shippingAddressSnapshot: { type: Schema.Types.Mixed, default: {} },
    quoteSnapshot: { type: Schema.Types.Mixed, required: true },
    items: { type: [orderItemSchema], required: true },
    statusHistory: { type: [orderStatusHistorySchema], default: [] },
  },
  { timestamps: true },
);

export type OrderDoc = InferSchemaType<typeof orderSchema> & { _id: mongoose.Types.ObjectId };
export const OrderModel = mongoose.model("Order", orderSchema);

const milestoneMediaSchema = new Schema(
  {
    url: { type: String, required: true },
    mimeType: { type: String, default: "image/jpeg" },
    caption: { type: String, default: "" },
    uploadedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const milestoneSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    sequenceOrder: { type: Number, default: 1, min: 1 },
    amountMinor: { type: Number, default: 0, min: 0 },
    currency: { type: String, required: true, uppercase: true, default: "USD" },
    dueDate: { type: Date, default: null },
    status: {
      type: String,
      enum: Object.values(MilestoneStatus),
      default: MilestoneStatus.PENDING,
      index: true,
    },
    completedAt: { type: Date, default: null },
    media: { type: [milestoneMediaSchema], default: [] },
  },
  { timestamps: true },
);

export type MilestoneDoc = InferSchemaType<typeof milestoneSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const MilestoneModel = mongoose.model("Milestone", milestoneSchema);

const shipmentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    carrier: { type: String, required: true, trim: true },
    trackingNumber: { type: String, required: true, trim: true },
    trackingUrl: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: Object.values(ShipmentStatus),
      default: ShipmentStatus.PREPARING,
      index: true,
    },
    isDemoTracking: { type: Boolean, default: true },
    dispatchedAt: { type: Date, default: null },
    estimatedDeliveryAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);

export type ShipmentDoc = InferSchemaType<typeof shipmentSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const ShipmentModel = mongoose.model("Shipment", shipmentSchema);
