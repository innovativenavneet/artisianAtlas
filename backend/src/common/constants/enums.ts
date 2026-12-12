export const UserRole = {
  BUYER: "BUYER",
  ARTISAN: "ARTISAN",
  ADMIN: "ADMIN",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const UserStatus = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  PENDING: "PENDING",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const VerificationStatus = {
  PENDING: "PENDING",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
} as const;
export type VerificationStatus =
  (typeof VerificationStatus)[keyof typeof VerificationStatus];

export const SourcingRequestStatus = {
  OPEN: "OPEN",
  ASSIGNED: "ASSIGNED",
  QUOTED: "QUOTED",
  ACCEPTED: "ACCEPTED",
  DECLINED: "DECLINED",
  CLOSED: "CLOSED",
} as const;
export type SourcingRequestStatus =
  (typeof SourcingRequestStatus)[keyof typeof SourcingRequestStatus];

export const QuoteStatus = {
  DRAFT: "DRAFT",
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  DECLINED: "DECLINED",
  EXPIRED: "EXPIRED",
  CANCELED: "CANCELED",
} as const;
export type QuoteStatus = (typeof QuoteStatus)[keyof typeof QuoteStatus];

export const OrderStatus = {
  DRAFT: "DRAFT",
  QUOTED: "QUOTED",
  QUOTE_ACCEPTED: "QUOTE_ACCEPTED",
  AWAITING_DEPOSIT: "AWAITING_DEPOSIT",
  CONFIRMED: "CONFIRMED",
  IN_PRODUCTION: "IN_PRODUCTION",
  QUALITY_CHECK: "QUALITY_CHECK",
  AWAITING_FINAL_PAYMENT: "AWAITING_FINAL_PAYMENT",
  READY_TO_SHIP: "READY_TO_SHIP",
  SHIPPED: "SHIPPED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
  ON_HOLD: "ON_HOLD",
  DISPUTED: "DISPUTED",
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const PaymentStatus = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  SUCCEEDED: "SUCCEEDED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  PARTIALLY_REFUNDED: "PARTIALLY_REFUNDED",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentType = {
  DEPOSIT: "DEPOSIT",
  MILESTONE: "MILESTONE",
  FINAL: "FINAL",
  REFUND: "REFUND",
} as const;
export type PaymentType = (typeof PaymentType)[keyof typeof PaymentType];

export const MilestoneStatus = {
  PENDING: "PENDING",
  IN_PROGRESS: "IN_PROGRESS",
  EVIDENCE_SUBMITTED: "EVIDENCE_SUBMITTED",
  APPROVED: "APPROVED",
  COMPLETED: "COMPLETED",
} as const;
export type MilestoneStatus =
  (typeof MilestoneStatus)[keyof typeof MilestoneStatus];

export const ShipmentStatus = {
  PREPARING: "PREPARING",
  DISPATCHED: "DISPATCHED",
  IN_TRANSIT: "IN_TRANSIT",
  CUSTOMS_CLEARANCE: "CUSTOMS_CLEARANCE",
  DELIVERED: "DELIVERED",
} as const;
export type ShipmentStatus = (typeof ShipmentStatus)[keyof typeof ShipmentStatus];

export const UsageActionType = {
  SAMPLE_REQUEST: "sample_request",
  DESIGN_REVISION: "design_revision",
  QUALITY_INSPECTION: "quality_inspection",
} as const;
export type UsageActionType =
  (typeof UsageActionType)[keyof typeof UsageActionType];

export const InvoiceType = {
  MILESTONE: "MILESTONE",
  FINAL: "FINAL",
  OVERAGE: "OVERAGE",
} as const;
export type InvoiceType = (typeof InvoiceType)[keyof typeof InvoiceType];

export const PlanCode = {
  STARTER: "STARTER",
  STUDIO: "STUDIO",
  TRADE: "TRADE",
} as const;
export type PlanCode = (typeof PlanCode)[keyof typeof PlanCode];
