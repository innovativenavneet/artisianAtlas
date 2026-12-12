import mongoose from "mongoose";
import {
  MilestoneStatus,
  OrderStatus,
  ShipmentStatus,
  UserRole,
} from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { buildPaginationMeta } from "../../common/pagination/pagination.ts";
import {
  ArtisanProfileModel,
  CompanyModel,
  InvoiceModel,
  MilestoneModel,
  OrderModel,
  PaymentModel,
  ShipmentModel,
} from "../../models/index.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { createNotification } from "../notifications/notifications.service.ts";
import { assertValidOrderTransition } from "./order-state-machine.ts";

export async function assertOrderAccess(
  actor: AuthenticatedUser,
  orderId: string,
) {
  const order = await OrderModel.findById(orderId);
  if (!order) {
    throw AppError.notFound("Order");
  }

  if (actor.role === UserRole.ADMIN) {
    return order;
  }

  if (actor.role === UserRole.BUYER) {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!company || !order.buyerCompanyId.equals(company._id)) {
      throw AppError.forbidden("You do not have access to this order");
    }
    return order;
  }

  if (actor.role === UserRole.ARTISAN) {
    const artisan = await ArtisanProfileModel.findOne({
      userId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (
      !artisan ||
      !order.artisanProfileId ||
      !order.artisanProfileId.equals(artisan._id)
    ) {
      throw AppError.forbidden("This order is not assigned to your artisan profile");
    }
    return order;
  }

  throw AppError.forbidden();
}

export async function listOrders(
  actor: AuthenticatedUser,
  query: { page: number; limit: number; status?: string },
) {
  const filter: Record<string, unknown> = {};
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
  } else if (actor.role === UserRole.ARTISAN) {
    const artisan = await ArtisanProfileModel.findOne({
      userId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!artisan) {
      return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
    }
    filter.artisanProfileId = artisan._id;
  }

  const [items, total] = await Promise.all([
    OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    OrderModel.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getOrderDetail(actor: AuthenticatedUser, orderId: string) {
  const order = await assertOrderAccess(actor, orderId);
  const [milestones, shipments] = await Promise.all([
    MilestoneModel.find({ orderId: order._id }).sort({ sequenceOrder: 1 }).lean(),
    ShipmentModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
  ]);
  return {
    ...order.toObject(),
    milestones,
    shipments,
  };
}

export async function acceptOrderFulfilment(
  actor: AuthenticatedUser,
  orderId: string,
  requestId?: string,
) {
  if (actor.role !== UserRole.ARTISAN && actor.role !== UserRole.ADMIN) {
    throw AppError.forbidden("Only assigned artisan or admin can accept fulfilment");
  }
  const order = await assertOrderAccess(actor, orderId);

  if (!order.artisanAcceptedAt) {
    order.artisanAcceptedAt = new Date();
  }

  if (order.depositPaid && order.status === OrderStatus.AWAITING_DEPOSIT) {
    order.status = OrderStatus.CONFIRMED;
    order.statusHistory.push({
      fromStatus: OrderStatus.AWAITING_DEPOSIT,
      toStatus: OrderStatus.CONFIRMED,
      actorUserId: new mongoose.Types.ObjectId(actor.userId),
      reason: "Deposit verified and fulfilment accepted",
      changedAt: new Date(),
    });
  } else if (order.status === OrderStatus.CONFIRMED) {
    order.status = OrderStatus.IN_PRODUCTION;
    order.statusHistory.push({
      fromStatus: OrderStatus.CONFIRMED,
      toStatus: OrderStatus.IN_PRODUCTION,
      actorUserId: new mongoose.Types.ObjectId(actor.userId),
      reason: "Artisan started production",
      changedAt: new Date(),
    });
  }

  await order.save();

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "ORDER_FULFILMENT_ACCEPTED",
    entityType: "Order",
    entityId: order._id.toString(),
    metadata: { status: order.status, depositPaid: order.depositPaid },
    requestId,
  });

  return order.toObject();
}

export async function transitionOrderStatus(
  actor: AuthenticatedUser,
  orderId: string,
  nextStatus: OrderStatus,
  reason: string,
  requestId?: string,
) {
  if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.ARTISAN) {
    throw AppError.forbidden("Buyers cannot directly change order production statuses");
  }
  const order = await assertOrderAccess(actor, orderId);
  const currentStatus = order.status as OrderStatus;

  if (
    actor.role === UserRole.ARTISAN &&
    nextStatus !== OrderStatus.IN_PRODUCTION &&
    nextStatus !== OrderStatus.QUALITY_CHECK
  ) {
    throw AppError.forbidden(
      "Artisans can only move assigned orders to IN_PRODUCTION or QUALITY_CHECK",
    );
  }

  assertValidOrderTransition({
    from: currentStatus,
    to: nextStatus,
    depositPaid: order.depositPaid,
    amountPaidMinor: order.amountPaidMinor,
    totalMinor: order.totalMinor,
  });

  order.status = nextStatus;
  order.statusHistory.push({
    fromStatus: currentStatus,
    toStatus: nextStatus,
    actorUserId: new mongoose.Types.ObjectId(actor.userId),
    reason: reason || `Transitioned to ${nextStatus}`,
    changedAt: new Date(),
  });
  await order.save();

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "ORDER_STATUS_CHANGED",
    entityType: "Order",
    entityId: order._id.toString(),
    metadata: { from: currentStatus, to: nextStatus, reason },
    requestId,
  });

  return order.toObject();
}

export async function addOrderMilestone(
  actor: AuthenticatedUser,
  orderId: string,
  body: {
    title: string;
    description: string;
    sequenceOrder: number;
    amountMinor: number;
    dueDate?: Date;
  },
  requestId?: string,
) {
  if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.ARTISAN) {
    throw AppError.forbidden("Only assigned artisan or admin can add milestones");
  }
  const order = await assertOrderAccess(actor, orderId);

  const milestone = await MilestoneModel.create({
    orderId: order._id,
    title: body.title,
    description: body.description,
    sequenceOrder: body.sequenceOrder,
    amountMinor: body.amountMinor,
    currency: order.currency,
    dueDate: body.dueDate ?? null,
    status: MilestoneStatus.PENDING,
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "MILESTONE_CREATED",
    entityType: "Milestone",
    entityId: milestone._id.toString(),
    metadata: { orderId: order._id.toString(), title: milestone.title },
    requestId,
  });

  return milestone.toObject();
}

export async function updateMilestone(
  actor: AuthenticatedUser,
  milestoneId: string,
  body: {
    title?: string;
    description?: string;
    status?: MilestoneStatus;
    dueDate?: Date;
  },
  requestId?: string,
) {
  if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.ARTISAN) {
    throw AppError.forbidden("Only assigned artisan or admin can update milestones");
  }
  const milestone = await MilestoneModel.findById(milestoneId);
  if (!milestone) {
    throw AppError.notFound("Milestone");
  }
  const order = await assertOrderAccess(actor, milestone.orderId.toString());

  if (body.title !== undefined) milestone.title = body.title;
  if (body.description !== undefined) milestone.description = body.description;
  if (body.dueDate !== undefined) milestone.dueDate = body.dueDate;
  if (body.status !== undefined) {
    milestone.status = body.status;
    if (body.status === MilestoneStatus.COMPLETED) {
      milestone.completedAt = new Date();
    }
  }
  await milestone.save();

  // Notify buyer when milestone evidence is submitted or completed
  if (
    body.status === MilestoneStatus.EVIDENCE_SUBMITTED ||
    body.status === MilestoneStatus.COMPLETED
  ) {
    const company = await CompanyModel.findById(order.buyerCompanyId).lean();
    if (company) {
      await createNotification({
        recipientUserId: company.ownerUserId.toString(),
        type: "MILESTONE_UPDATED",
        title: `Production Milestone Update: ${milestone.title}`,
        body: `Order ${order.orderNumber} milestone "${milestone.title}" is now ${milestone.status}.`,
        metadata: {
          orderId: order._id.toString(),
          milestoneId: milestone._id.toString(),
        },
      });
    }
  }

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "MILESTONE_UPDATED",
    entityType: "Milestone",
    entityId: milestone._id.toString(),
    metadata: body,
    requestId,
  });

  return milestone.toObject();
}

export async function addMilestoneMedia(
  actor: AuthenticatedUser,
  milestoneId: string,
  mediaInput: { url: string; mimeType: string; caption: string },
  requestId?: string,
) {
  if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.ARTISAN) {
    throw AppError.forbidden("Only assigned artisan or admin can attach milestone media");
  }
  const milestone = await MilestoneModel.findById(milestoneId);
  if (!milestone) {
    throw AppError.notFound("Milestone");
  }
  const order = await assertOrderAccess(actor, milestone.orderId.toString());

  milestone.media.push({
    url: mediaInput.url,
    mimeType: mediaInput.mimeType,
    caption: mediaInput.caption,
    uploadedByUserId: new mongoose.Types.ObjectId(actor.userId),
    uploadedAt: new Date(),
  });
  if (milestone.status === MilestoneStatus.PENDING || milestone.status === MilestoneStatus.IN_PROGRESS) {
    milestone.status = MilestoneStatus.EVIDENCE_SUBMITTED;
  }
  await milestone.save();

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "MILESTONE_MEDIA_ADDED",
    entityType: "Milestone",
    entityId: milestone._id.toString(),
    metadata: { orderId: order._id.toString(), url: mediaInput.url },
    requestId,
  });

  return milestone.toObject();
}

export async function addOrderShipment(
  actor: AuthenticatedUser,
  orderId: string,
  body: {
    carrier: string;
    trackingNumber: string;
    trackingUrl?: string;
    status: ShipmentStatus;
    estimatedDeliveryAt?: Date;
    notes: string;
  },
  requestId?: string,
) {
  const order = await OrderModel.findById(orderId);
  if (!order) {
    throw AppError.notFound("Order");
  }

  if (order.amountPaidMinor < order.totalMinor) {
    throw AppError.unprocessable(
      "Cannot ship order until full required balance has been paid and verified",
    );
  }

  const shipment = await ShipmentModel.create({
    orderId: order._id,
    carrier: body.carrier,
    trackingNumber: body.trackingNumber,
    trackingUrl: body.trackingUrl ?? "",
    status: body.status,
    isDemoTracking: true,
    dispatchedAt: body.status === ShipmentStatus.DISPATCHED ? new Date() : null,
    estimatedDeliveryAt: body.estimatedDeliveryAt ?? null,
    deliveredAt: body.status === ShipmentStatus.DELIVERED ? new Date() : null,
    notes: body.notes,
  });

  if (
    body.status === ShipmentStatus.DISPATCHED &&
    (order.status === OrderStatus.READY_TO_SHIP || order.status === OrderStatus.IN_PRODUCTION || order.status === OrderStatus.CONFIRMED)
  ) {
    const prev = order.status;
    order.status = OrderStatus.SHIPPED;
    order.statusHistory.push({
      fromStatus: prev,
      toStatus: OrderStatus.SHIPPED,
      actorUserId: new mongoose.Types.ObjectId(actor.userId),
      reason: `Dispatched via ${body.carrier} (${body.trackingNumber})`,
      changedAt: new Date(),
    });
    await order.save();
  }

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "SHIPMENT_RECORDED",
    entityType: "Shipment",
    entityId: shipment._id.toString(),
    metadata: { orderId: order._id.toString(), trackingNumber: body.trackingNumber },
    requestId,
  });

  return shipment.toObject();
}

export async function getOrderTimeline(actor: AuthenticatedUser, orderId: string) {
  const order = await assertOrderAccess(actor, orderId);

  const [milestones, payments, invoices, shipments] = await Promise.all([
    MilestoneModel.find({ orderId: order._id }).lean(),
    PaymentModel.find({ orderId: order._id }).lean(),
    InvoiceModel.find({ orderId: order._id }).lean(),
    ShipmentModel.find({ orderId: order._id }).lean(),
  ]);

  const events: Array<{
    timestamp: Date;
    kind: string;
    title: string;
    details: Record<string, unknown>;
  }> = [];

  for (const h of order.statusHistory) {
    events.push({
      timestamp: h.changedAt ?? order.createdAt,
      kind: "ORDER_STATUS",
      title: `Order status -> ${h.toStatus}`,
      details: { fromStatus: h.fromStatus, toStatus: h.toStatus, reason: h.reason },
    });
  }

  for (const m of milestones) {
    events.push({
      timestamp: m.updatedAt ?? m.createdAt,
      kind: "MILESTONE",
      title: `Milestone: ${m.title} (${m.status})`,
      details: { milestoneId: m._id.toString(), mediaCount: m.media.length },
    });
  }

  for (const p of payments) {
    events.push({
      timestamp: p.paidAt ?? p.createdAt,
      kind: "PAYMENT",
      title: `Payment ${p.type} (${p.status})`,
      details: {
        paymentId: p._id.toString(),
        amountMinor: p.amountMinor,
        currency: p.currency,
      },
    });
  }

  for (const inv of invoices) {
    events.push({
      timestamp: inv.paidAt ?? inv.createdAt,
      kind: "INVOICE",
      title: `Invoice ${inv.invoiceType} (${inv.status})`,
      details: {
        invoiceId: inv._id.toString(),
        stripeInvoiceId: inv.stripeInvoiceId,
        amountMinor: inv.amountMinor,
        hostedInvoiceUrl: inv.hostedInvoiceUrl,
      },
    });
  }

  for (const s of shipments) {
    events.push({
      timestamp: s.dispatchedAt ?? s.createdAt,
      kind: "SHIPMENT",
      title: `Shipment ${s.carrier} (${s.status})`,
      details: {
        trackingNumber: s.trackingNumber,
        isDemoTracking: s.isDemoTracking,
      },
    });
  }

  events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  return {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    currentStatus: order.status,
    totalMinor: order.totalMinor,
    amountPaidMinor: order.amountPaidMinor,
    currency: order.currency,
    events,
  };
}

export async function confirmOrderDelivery(
  actor: AuthenticatedUser,
  orderId: string,
  requestId?: string,
) {
  if (actor.role !== UserRole.BUYER) {
    throw AppError.forbidden("Only the buyer company can confirm delivery");
  }
  const order = await assertOrderAccess(actor, orderId);
  if (order.status === OrderStatus.DELIVERED) {
    return order.toObject();
  }
  if (order.status !== OrderStatus.SHIPPED && order.status !== OrderStatus.READY_TO_SHIP) {
    throw AppError.unprocessable(
      `Cannot confirm delivery when order is in ${order.status} status`,
    );
  }

  const prev = order.status;
  order.status = OrderStatus.DELIVERED;
  order.statusHistory.push({
    fromStatus: prev,
    toStatus: OrderStatus.DELIVERED,
    actorUserId: new mongoose.Types.ObjectId(actor.userId),
    reason: "Delivery confirmed by buyer",
    changedAt: new Date(),
  });
  await order.save();

  await ShipmentModel.updateMany(
    { orderId: order._id, status: { $ne: ShipmentStatus.DELIVERED } },
    { $set: { status: ShipmentStatus.DELIVERED, deliveredAt: new Date() } },
  );

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "ORDER_DELIVERY_CONFIRMED",
    entityType: "Order",
    entityId: order._id.toString(),
    requestId,
  });

  return order.toObject();
}
