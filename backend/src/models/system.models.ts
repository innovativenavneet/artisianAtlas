import mongoose, { Schema, type InferSchemaType } from "mongoose";

const webhookEventSchema = new Schema(
  {
    stripeEventId: { type: String, required: true, unique: true },
    eventType: { type: String, required: true, index: true },
    payloadRedacted: { type: Schema.Types.Mixed, default: {} },
    processingStatus: {
      type: String,
      enum: ["PROCESSING", "PROCESSED", "FAILED"],
      default: "PROCESSING",
      index: true,
    },
    attempts: { type: Number, default: 1, min: 1 },
    processedAt: { type: Date, default: null },
    error: { type: String, default: null },
  },
  { timestamps: true },
);

export type WebhookEventDoc = InferSchemaType<typeof webhookEventSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const WebhookEventModel = mongoose.model("WebhookEvent", webhookEventSchema);

const auditLogSchema = new Schema(
  {
    actorUserId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actorRole: { type: String, default: "SYSTEM" },
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true, index: true },
    entityId: { type: String, required: true, index: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    requestId: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type AuditLogDoc = InferSchemaType<typeof auditLogSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const AuditLogModel = mongoose.model("AuditLog", auditLogSchema);

const notificationSchema = new Schema(
  {
    recipientUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: { type: String, required: true, index: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type NotificationDoc = InferSchemaType<typeof notificationSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const NotificationModel = mongoose.model("Notification", notificationSchema);

const reviewSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    buyerCompanyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    reviewerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    artisanProfileId: {
      type: Schema.Types.ObjectId,
      ref: "ArtisanProfile",
      default: null,
      index: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true, trim: true },
    comment: { type: String, required: true, trim: true },
    photos: { type: [String], default: [] },
  },
  { timestamps: true },
);

reviewSchema.index({ orderId: 1, buyerCompanyId: 1 }, { unique: true });

export type ReviewDoc = InferSchemaType<typeof reviewSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const ReviewModel = mongoose.model("Review", reviewSchema);
