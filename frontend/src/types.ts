export type Screen =
  | "home"
  | "marketplace"
  | "stories"
  | "product"
  | "artisans"
  | "artisan"
  | "sourcing"
  | "sourcing-guide"
  | "assistant"
  | "buyer"
  | "quote"
  | "deposit"
  | "confirmation"
  | "tracking"
  | "invoice"
  | "shipment"
  | "review"
  | "artisan-dashboard"
  | "products"
  | "admin";

export type UserRole = "BUYER" | "ARTISAN" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyId: string | null;
  artisanProfileId: string | null;
}

export interface Company {
  _id: string;
  ownerUserId: string;
  name: string;
  country: string;
  industry: string;
  registrationNumber: string;
  taxId: string;
  website: string;
  phone: string;
  preferredCurrency: string;
}

export interface ArtisanProfile {
  _id: string;
  userId: string;
  businessName: string;
  location: string;
  craftSpecialties: string[];
  description: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  leadTimeDays: number;
  createdAt?: string;
  // Extended rich directory metadata (illustrative / sample or workshop-supplied)
  imageUrl?: string;
  shortStory?: string;
  materialsAndTechniques?: string[];
  productExamples?: string[];
  b2bCapabilities?: string[];
  monthlyCapacity?: string;
  isSample?: boolean;
}

export interface ProductImage {
  _id?: string;
  url: string;
  sortOrder: number;
  altText: string;
}

export interface Product {
  _id: string;
  artisanProfileId: string;
  artisan?: {
    _id: string;
    businessName: string;
    location: string;
    verificationStatus?: string;
    leadTimeDays?: number;
    craftSpecialties?: string[];
    description?: string;
  };
  category: string;
  name: string;
  description: string;
  baseAmountMinor: number;
  maxAmountMinor?: number;
  currency: string;
  minOrderQuantity: number;
  customizable: boolean;
  materials: string[];
  active: boolean;
  images: ProductImage[];
  createdAt?: string;
  updatedAt?: string;
  // Extended catalog metadata
  dimensions?: string;
  customizationOptions?: string[];
  leadTimeDays?: number;
  origin?: string;
  techniques?: string;
  storyExcerpt?: string;
  isSample?: boolean;
}

export interface StoryObject {
  id: string;
  productId: string;
  title: string;
  category: string;
  originRegion: string;
  imageUrl: string;
  materialsAndTechniques: string[];
  dimensions: string;
  shortStory: string;
  makingProcess: string[];
  artisanName: string;
  artisanId: string;
  indicativePriceRange: string;
  leadTimeDays: number;
  isSample: boolean;
}

export interface StructuredSourcingBrief {
  title: string;
  productType: string;
  designStyle: string;
  dimensions: string;
  materialPreferences: string;
  quantity: number;
  targetUnitBudgetUsd: number;
  currency: string;
  destinationCountry: string;
  customizationRequirements: string;
  targetTimeline: string;
  description: string;
}

export interface SourcingRequestFile {
  url: string;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
}

export interface SourcingRequest {
  _id: string;
  buyerCompanyId: string;
  requesterUserId: string;
  assignedArtisanId: string | null;
  title: string;
  description: string;
  productType: string;
  quantity: number;
  dimensions: string;
  materialPreferences: string;
  targetBudgetMinor: number;
  currency: string;
  destinationCountry: string;
  status: "OPEN" | "ASSIGNED" | "QUOTED" | "ACCEPTED" | "DECLINED" | "CLOSED";
  files: SourcingRequestFile[];
  createdAt: string;
  updatedAt?: string;
}

export interface QuoteLineItem {
  _id?: string;
  productId?: string | null;
  description: string;
  quantity: number;
  unitAmountMinor: number;
  currency: string;
  lineTotalMinor: number;
}

export interface Quote {
  _id: string;
  sourcingRequestId: string;
  buyerCompanyId: string;
  assignedArtisanId:
    | string
    | { _id: string; businessName: string; location: string }
    | null;
  stripeQuoteId: string | null;
  stripeQuoteStatus: string | null;
  stripeSyncFallbackReason: string | null;
  status: "DRAFT" | "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED" | "CANCELED";
  currency: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  dutiesIncluded: boolean;
  totalMinor: number;
  depositPercent: number;
  expiresAt: string;
  terms: string;
  acceptedAt?: string | null;
  declinedAt?: string | null;
  lineItems: QuoteLineItem[];
  createdAt: string;
}

export interface MilestoneMedia {
  _id?: string;
  url: string;
  mimeType: string;
  caption: string;
  uploadedAt: string;
}

export interface Milestone {
  _id: string;
  orderId: string;
  title: string;
  description: string;
  sequenceOrder: number;
  amountMinor: number;
  currency: string;
  dueDate: string | null;
  status: "PENDING" | "IN_PROGRESS" | "EVIDENCE_SUBMITTED" | "APPROVED" | "COMPLETED";
  completedAt: string | null;
  media: MilestoneMedia[];
  createdAt: string;
  updatedAt: string;
}

export interface Shipment {
  _id: string;
  orderId: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  status: "PREPARING" | "DISPATCHED" | "IN_TRANSIT" | "CUSTOMS_CLEARANCE" | "DELIVERED";
  isDemoTracking: boolean;
  dispatchedAt: string | null;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  notes: string;
  createdAt: string;
}

export interface OrderItem {
  _id?: string;
  productId?: string | null;
  description: string;
  quantity: number;
  unitAmountMinor: number;
  lineTotalMinor: number;
}

export interface Order {
  _id: string;
  quoteId: string;
  sourcingRequestId: string;
  buyerCompanyId: string | { _id: string; name: string; country: string };
  artisanProfileId: string | { _id: string; businessName: string; location: string } | null;
  orderNumber: string;
  currency: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  depositAmountMinor: number;
  amountPaidMinor: number;
  depositPaid: boolean;
  artisanAcceptedAt: string | null;
  status: string;
  shippingAddressSnapshot: Record<string, unknown>;
  quoteSnapshot: Record<string, unknown>;
  items: OrderItem[];
  statusHistory: Array<{
    fromStatus: string | null;
    toStatus: string;
    reason: string;
    changedAt: string;
  }>;
  milestones?: Milestone[];
  shipments?: Shipment[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderTimeline {
  orderId: string;
  orderNumber: string;
  currentStatus: string;
  totalMinor: number;
  amountPaidMinor: number;
  currency: string;
  events: Array<{
    timestamp: string;
    kind: string;
    title: string;
    details: Record<string, unknown>;
  }>;
}

export interface Invoice {
  _id: string;
  orderId: string | null;
  milestoneId: string | null;
  companyId: string;
  stripeInvoiceId: string;
  amountMinor: number;
  amountPaidMinor: number;
  currency: string;
  status: "draft" | "open" | "paid" | "void" | "uncollectible";
  hostedInvoiceUrl: string | null;
  invoicePdfUrl: string | null;
  dueDate: string | null;
  invoiceType: "MILESTONE" | "FINAL" | "OVERAGE";
  paidAt: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  _id: string;
  orderId: string;
  amountMinor: number;
  currency: string;
  type: "DEPOSIT" | "MILESTONE" | "FINAL" | "REFUND";
  status: "PENDING" | "PROCESSING" | "SUCCEEDED" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";
  checkoutUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface PlanConfig {
  _id: string;
  code: "STARTER" | "STUDIO" | "TRADE";
  name: string;
  monthlyAmountMinor: number;
  currency: string;
  sampleAllowance: number;
  revisionAllowance: number;
  inspectionAllowance: number;
  overageSampleMinor: number;
  overageRevisionMinor: number;
  overageInspectionMinor: number;
}

export interface SubscriptionState {
  subscription: {
    _id: string;
    planCode: "STARTER" | "STUDIO" | "TRADE";
    status: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  } | null;
  plan: PlanConfig | null;
  schedule: {
    _id: string;
    stripeScheduleId: string;
    status: string;
    phasesSnapshot: Array<{ startDate: string; endDate: string | null }>;
  } | null;
}

export interface UsageAllowanceBucket {
  includedAllowance: number;
  usedTotal: number;
  remainingAllowance: number;
  billableOverageUnits: number;
  estimatedOverageMinor: number;
  currency: string;
}

export interface UsageSummary {
  hasActiveSubscription: boolean;
  planCode?: string;
  period: { start: string; end: string } | null;
  allowances: Record<string, UsageAllowanceBucket>;
  events: Array<{
    _id: string;
    actionType: string;
    quantity: number;
    includedInAllowance: number;
    billableQuantity: number;
    status: string;
    eventTimestamp: string;
  }>;
}

export interface CreditData {
  note: string;
  activeBalanceMinor: number;
  grants: Array<{
    _id: string;
    name: string;
    category: string;
    amountMinor: number;
    remainingAmountMinor: number;
    currency: string;
    status: string;
    stripeApplied: boolean;
    expiresAt: string | null;
  }>;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  body: string;
  metadata: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface ReviewItem {
  _id: string;
  orderId: string;
  artisanProfileId: string | null;
  rating: number;
  title: string;
  comment: string;
  photos: string[];
  createdAt: string;
}

export interface AdminOverview {
  gmvMinor: number;
  collectedMinor: number;
  totalBuyers: number;
  verifiedArtisans: number;
  totalArtisans: number;
  openRequests: number;
  totalOrders: number;
  disputedOrders: number;
  quoteConversionPct: number;
  recentOrders: Order[];
}

export interface AuditLogItem {
  _id: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}
