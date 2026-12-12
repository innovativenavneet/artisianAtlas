import type {
  AdminOverview,
  ArtisanProfile,
  AuditLogItem,
  AuthUser,
  Company,
  CreditData,
  Invoice,
  Milestone,
  NotificationItem,
  Order,
  OrderTimeline,
  PaymentRecord,
  PlanConfig,
  Product,
  Quote,
  ReviewItem,
  Shipment,
  SourcingRequest,
  SubscriptionState,
  UsageSummary,
} from "../types.ts";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

const ACCESS_KEY = "gc_access_token";
const REFRESH_KEY = "gc_refresh_token";
const USER_KEY = "gc_user";

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown[];

  constructor(status: number, code: string, message: string, details: unknown[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredSession(): {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
} {
  try {
    const accessToken = localStorage.getItem(ACCESS_KEY);
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    const user = rawUser ? (JSON.parse(rawUser) as AuthUser) : null;
    return { accessToken, refreshToken, user };
  } catch {
    return { accessToken: null, refreshToken: null, user: null };
  }
}

export function saveSession(data: {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}) {
  localStorage.setItem(ACCESS_KEY, data.accessToken);
  localStorage.setItem(REFRESH_KEY, data.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

export function clearSession() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const { refreshToken } = getStoredSession();
    if (!refreshToken) return null;
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearSession();
        return null;
      }
      const json = (await res.json()) as {
        data: { accessToken: string; refreshToken: string; user: AuthUser };
      };
      saveSession(json.data);
      return json.data.accessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<{ data: T; meta: Record<string, unknown> }> {
  const { auth = true, headers, ...init } = options;
  const session = getStoredSession();
  const reqHeaders = new Headers(headers);

  if (!(init.body instanceof FormData) && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }
  if (auth && session.accessToken) {
    reqHeaders.set("Authorization", `Bearer ${session.accessToken}`);
  }

  let res = await fetch(`${API_BASE}/api/v1${path}`, {
    ...init,
    headers: reqHeaders,
  });

  if (res.status === 401 && auth && session.refreshToken) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      reqHeaders.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(`${API_BASE}/api/v1${path}`, {
        ...init,
        headers: reqHeaders,
      });
    }
  }

  const payload = (await res.json().catch(() => ({}))) as {
    data?: T;
    meta?: Record<string, unknown>;
    error?: { code?: string; message?: string; details?: unknown[] };
  };

  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload.error?.code ?? "API_ERROR",
      payload.error?.message ?? `Request failed (${res.status})`,
      payload.error?.details ?? [],
    );
  }

  if (!payload || typeof payload !== "object" || !("data" in payload)) {
    throw new ApiError(
      res.status,
      "INVALID_RESPONSE",
      "Unexpected response from API server (expected JSON).",
    );
  }

  return {
    data: payload.data as T,
    meta: payload.meta ?? {},
  };
}

export const api = {
  // Auth
  async login(email: string, password: string) {
    const res = await request<{ accessToken: string; refreshToken: string; user: AuthUser }>(
      "/auth/login",
      { method: "POST", auth: false, body: JSON.stringify({ email, password }) },
    );
    saveSession(res.data);
    return res.data;
  },
  async register(body: {
    email: string;
    password: string;
    name: string;
    role: "BUYER" | "ARTISAN";
    companyName?: string;
    country?: string;
    businessName?: string;
    location?: string;
  }) {
    const res = await request<{ accessToken: string; refreshToken: string; user: AuthUser }>(
      "/auth/register",
      { method: "POST", auth: false, body: JSON.stringify(body) },
    );
    saveSession(res.data);
    return res.data;
  },
  async logout() {
    const { refreshToken } = getStoredSession();
    try {
      await request("/auth/logout", {
        method: "POST",
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
    } finally {
      clearSession();
    }
  },
  async me() {
    const res = await request<AuthUser>("/auth/me");
    return res.data;
  },

  // Company
  async getMyCompany() {
    const res = await request<Company>("/companies/me");
    return res.data;
  },
  async updateMyCompany(body: Partial<Company>) {
    const res = await request<Company>("/companies/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return res.data;
  },

  // Products & Artisans (public discovery + artisan CRUD)
  async listProducts(params?: {
    category?: string;
    search?: string;
    artisanProfileId?: string;
    includeInactive?: boolean;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    qs.set("limit", String(params?.limit ?? 50));
    if (params?.category && params.category !== "All products") qs.set("category", params.category);
    if (params?.search) qs.set("search", params.search);
    if (params?.artisanProfileId) qs.set("artisanProfileId", params.artisanProfileId);
    if (params?.includeInactive) qs.set("includeInactive", "true");
    const res = await request<Product[]>(`/products?${qs.toString()}`, { auth: false });
    return res.data;
  },
  async getProduct(id: string) {
    const res = await request<Product>(`/products/${id}`, { auth: false });
    return res.data;
  },
  async createProduct(body: {
    category: string;
    name: string;
    description: string;
    baseAmountMinor: number;
    currency?: string;
    minOrderQuantity: number;
    customizable: boolean;
    materials: string[];
    images: Array<{ url: string; sortOrder: number; altText: string }>;
    artisanProfileId?: string;
  }) {
    const res = await request<Product>("/products", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async updateProduct(id: string, body: Record<string, unknown>) {
    const res = await request<Product>(`/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async deactivateProduct(id: string) {
    const res = await request<Product>(`/products/${id}`, { method: "DELETE" });
    return res.data;
  },

  async listArtisans(params?: { specialty?: string; search?: string; limit?: number }) {
    const qs = new URLSearchParams();
    qs.set("limit", String(params?.limit ?? 30));
    if (params?.specialty) qs.set("specialty", params.specialty);
    if (params?.search) qs.set("search", params.search);
    const res = await request<ArtisanProfile[]>(`/artisans?${qs.toString()}`, { auth: false });
    return res.data;
  },
  async getArtisan(id: string) {
    const res = await request<
      ArtisanProfile & { products: Product[]; reviews: ReviewItem[] }
    >(`/artisans/${id}`, { auth: false });
    return res.data;
  },
  async getMyArtisanProfile() {
    const res = await request<ArtisanProfile>("/artisans/me");
    return res.data;
  },

  // Uploads
  async uploadFile(file: File, folder = "attachments") {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", folder);
    const res = await request<{
      url: string;
      mimeType: string;
      originalName: string;
      sizeBytes: number;
    }>("/uploads", { method: "POST", body: form });
    return res.data;
  },

  // Sourcing Requests
  async listSourcingRequests(status?: string) {
    const qs = new URLSearchParams({ limit: "50" });
    if (status) qs.set("status", status);
    const res = await request<SourcingRequest[]>(`/sourcing-requests?${qs.toString()}`);
    return res.data;
  },
  async createSourcingRequest(body: {
    title: string;
    description: string;
    productType: string;
    quantity: number;
    dimensions?: string;
    materialPreferences?: string;
    targetBudgetMinor: number;
    currency?: string;
    destinationCountry: string;
    files?: Array<{ url: string; mimeType: string; originalName: string; sizeBytes: number }>;
  }) {
    const res = await request<SourcingRequest>("/sourcing-requests", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async assignArtisan(sourcingRequestId: string, artisanProfileId: string) {
    const res = await request<SourcingRequest>(`/sourcing-requests/${sourcingRequestId}/assign`, {
      method: "PATCH",
      body: JSON.stringify({ artisanProfileId }),
    });
    return res.data;
  },
  async createQuoteForRequest(
    sourcingRequestId: string,
    body: {
      currency?: string;
      shippingMinor: number;
      taxMinor: number;
      dutiesIncluded?: boolean;
      depositPercent: number;
      expiresAt: string;
      terms: string;
      lineItems: Array<{
        productId?: string;
        description: string;
        quantity: number;
        unitAmountMinor: number;
      }>;
    },
  ) {
    const res = await request<Quote>(`/sourcing-requests/${sourcingRequestId}/quotes`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },

  // Quotes
  async listQuotes(params?: { sourcingRequestId?: string; status?: string }) {
    const qs = new URLSearchParams({ limit: "50" });
    if (params?.sourcingRequestId) qs.set("sourcingRequestId", params.sourcingRequestId);
    if (params?.status) qs.set("status", params.status);
    const res = await request<Quote[]>(`/quotes?${qs.toString()}`);
    return res.data;
  },
  async getQuote(id: string) {
    const res = await request<Quote>(`/quotes/${id}`);
    return res.data;
  },
  async submitQuote(id: string) {
    const res = await request<Quote>(`/quotes/${id}/submit`, { method: "POST" });
    return res.data;
  },
  async acceptQuote(id: string) {
    const res = await request<{ quote: Quote; order: Order }>(`/quotes/${id}/accept`, {
      method: "POST",
    });
    return res.data;
  },
  async declineQuote(id: string, reason?: string) {
    const res = await request<Quote>(`/quotes/${id}/decline`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    return res.data;
  },

  // Orders, Milestones, Shipments, Payments, Invoices
  async listOrders(status?: string) {
    const qs = new URLSearchParams({ limit: "50" });
    if (status) qs.set("status", status);
    const res = await request<Order[]>(`/orders?${qs.toString()}`);
    return res.data;
  },
  async getOrder(id: string) {
    const res = await request<Order>(`/orders/${id}`);
    return res.data;
  },
  async getOrderTimeline(id: string) {
    const res = await request<OrderTimeline>(`/orders/${id}/timeline`);
    return res.data;
  },
  async acceptOrderFulfilment(id: string) {
    const res = await request<Order>(`/orders/${id}/accept`, { method: "POST" });
    return res.data;
  },
  async updateOrderStatus(id: string, status: string, reason = "") {
    const res = await request<Order>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, reason }),
    });
    return res.data;
  },
  async addOrderMilestone(
    orderId: string,
    body: {
      title: string;
      description?: string;
      sequenceOrder?: number;
      amountMinor?: number;
    },
  ) {
    const res = await request<Milestone>(`/orders/${orderId}/milestones`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async updateMilestone(milestoneId: string, body: { status?: string; description?: string }) {
    const res = await request<Milestone>(`/milestones/${milestoneId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async addMilestoneMedia(
    milestoneId: string,
    body: { url: string; mimeType?: string; caption?: string },
  ) {
    const res = await request<Milestone>(`/milestones/${milestoneId}/media`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async addShipment(
    orderId: string,
    body: {
      carrier: string;
      trackingNumber: string;
      trackingUrl?: string;
      status: string;
      estimatedDeliveryAt?: string;
      notes?: string;
    },
  ) {
    const res = await request<Shipment>(`/orders/${orderId}/shipments`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async confirmDelivery(orderId: string) {
    const res = await request<Order>(`/orders/${orderId}/confirm-delivery`, { method: "POST" });
    return res.data;
  },
  async createDepositCheckout(orderId: string, successUrl?: string, cancelUrl?: string) {
    const res = await request<{
      paymentId: string;
      sessionId: string;
      url: string | null;
      amountMinor: number;
      currency: string;
      reused: boolean;
    }>(`/orders/${orderId}/deposit-checkout`, {
      method: "POST",
      body: JSON.stringify({ successUrl, cancelUrl }),
    });
    return res.data;
  },
  async listOrderPayments(orderId: string) {
    const res = await request<PaymentRecord[]>(`/orders/${orderId}/payments`);
    return res.data;
  },
  async createOrderInvoice(
    orderId: string,
    body: {
      invoiceType: "MILESTONE" | "FINAL";
      amountMinor?: number;
      description?: string;
      daysUntilDue?: number;
    },
  ) {
    const res = await request<Invoice>(`/orders/${orderId}/invoices`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async listInvoices(orderId?: string) {
    const qs = new URLSearchParams({ limit: "50" });
    if (orderId) qs.set("orderId", orderId);
    const res = await request<Invoice[]>(`/invoices?${qs.toString()}`);
    return res.data;
  },

  // Billing, Subscriptions, Usage, Credits
  async listPlans() {
    const res = await request<PlanConfig[]>("/billing/plans", { auth: false });
    return res.data;
  },
  async createSubscriptionCheckout(planCode: string, successUrl?: string, cancelUrl?: string) {
    const res = await request<{ sessionId: string; url: string | null; planCode: string }>(
      "/billing/checkout-session",
      { method: "POST", body: JSON.stringify({ planCode, successUrl, cancelUrl }) },
    );
    return res.data;
  },
  async getSubscription() {
    const res = await request<SubscriptionState>("/billing/subscription");
    return res.data;
  },
  async cancelSubscription(immediate = false) {
    const res = await request("/billing/subscription/cancel", {
      method: "POST",
      body: JSON.stringify({ immediate }),
    });
    return res.data;
  },
  async schedulePlanChange(targetPlanCode: string) {
    const res = await request("/billing/subscription/schedule-change", {
      method: "POST",
      body: JSON.stringify({ targetPlanCode, effectiveAt: "next_period_end" }),
    });
    return res.data;
  },
  async getUsageSummary() {
    const res = await request<UsageSummary>("/billing/usage");
    return res.data;
  },
  async recordUsageEvent(actionType: string, quantity = 1, metadata: Record<string, unknown> = {}) {
    const idempotencyKey = `ui_${actionType}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const res = await request("/billing/usage-events", {
      method: "POST",
      body: JSON.stringify({ actionType, quantity, idempotencyKey, metadata }),
    });
    return res.data;
  },
  async getCredits() {
    const res = await request<CreditData>("/billing/credits");
    return res.data;
  },

  // Reviews & Assistant & Notifications
  async listReviews(params?: { artisanProfileId?: string; orderId?: string }) {
    const qs = new URLSearchParams();
    if (params?.artisanProfileId) qs.set("artisanProfileId", params.artisanProfileId);
    if (params?.orderId) qs.set("orderId", params.orderId);
    const res = await request<ReviewItem[]>(`/reviews?${qs.toString()}`, { auth: false });
    return res.data;
  },
  async submitReview(body: {
    orderId: string;
    rating: number;
    title: string;
    comment: string;
    photos?: string[];
  }) {
    const res = await request<ReviewItem>("/reviews", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async chatAssistant(
    message: string,
    history: Array<{ role: "user" | "assistant"; content: string }>,
  ) {
    const res = await request<{
      reply: string;
      usedLlm: boolean;
      recommendedProducts: Product[];
      recommendedArtisans: ArtisanProfile[];
      suggestedBrief: { title: string; productType: string; description: string };
    }>("/assistant/chat", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ message, history }),
    });
    return res.data;
  },
  async listNotifications() {
    const res = await request<NotificationItem[]>("/notifications?limit=25");
    return res.data;
  },
  async markNotificationRead(id: string) {
    const res = await request<NotificationItem>(`/notifications/${id}/read`, {
      method: "PATCH",
    });
    return res.data;
  },

  // Admin
  async getAdminOverview() {
    const res = await request<AdminOverview>("/admin/overview");
    return res.data;
  },
  async listAdminCompanies() {
    const res = await request<Company[]>("/admin/companies?limit=50");
    return res.data;
  },
  async grantCompanyCredit(
    companyId: string,
    body: { amountMinor: number; currency?: string; category?: "promotional" | "paid"; name: string },
  ) {
    const res = await request(`/admin/companies/${companyId}/credits`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.data;
  },
  async createTestClock(name: string, planCode: string, customerEmail: string) {
    const res = await request<{
      testClock: { id: string; frozen_time: number; status: string };
      customerId: string;
      subscription: { id: string; status: string; planCode: string };
    }>("/admin/test-clocks", {
      method: "POST",
      body: JSON.stringify({ name, planCode, customerEmail }),
    });
    return res.data;
  },
  async advanceTestClock(clockId: string, advanceDays = 31) {
    const res = await request<{
      testClock: { id: string; frozen_time: number; status: string };
      customers: Array<{
        customerId: string;
        subscriptions: Array<{ id: string; status: string }>;
        invoices: Array<{ id: string; status: string; amountDue: number; amountPaid: number; currency: string }>;
      }>;
    }>(`/admin/test-clocks/${clockId}/advance`, {
      method: "POST",
      body: JSON.stringify({ advanceDays }),
    });
    return res.data;
  },
  async listAuditLogs() {
    const res = await request<AuditLogItem[]>("/admin/audit-logs?limit=25");
    return res.data;
  },
};
