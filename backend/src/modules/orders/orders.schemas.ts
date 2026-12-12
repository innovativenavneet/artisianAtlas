import { z } from "zod";
import {
  MilestoneStatus,
  OrderStatus,
  ShipmentStatus,
} from "../../common/constants/enums.ts";
import { paginationQuerySchema } from "../../common/pagination/pagination.ts";

export const listOrdersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(Object.values(OrderStatus) as [string, ...string[]]).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(Object.values(OrderStatus) as [string, ...string[]]),
  reason: z.string().max(400).default(""),
});

export const createMilestoneSchema = z.object({
  title: z.string().min(2).max(160).trim(),
  description: z.string().max(1500).trim().default(""),
  sequenceOrder: z.coerce.number().int().min(1).default(1),
  amountMinor: z.coerce.number().int().min(0).default(0),
  dueDate: z.coerce.date().optional(),
});

export const updateMilestoneSchema = z.object({
  title: z.string().min(2).max(160).trim().optional(),
  description: z.string().max(1500).trim().optional(),
  status: z
    .enum(Object.values(MilestoneStatus) as [string, ...string[]])
    .optional(),
  dueDate: z.coerce.date().optional(),
});

export const addMilestoneMediaSchema = z.object({
  url: z.url(),
  mimeType: z.string().default("image/jpeg"),
  caption: z.string().max(300).default(""),
});

export const createShipmentSchema = z.object({
  carrier: z.string().min(2).max(120).trim(),
  trackingNumber: z.string().min(3).max(120).trim(),
  trackingUrl: z.url().optional(),
  status: z
    .enum(Object.values(ShipmentStatus) as [string, ...string[]])
    .default(ShipmentStatus.DISPATCHED),
  estimatedDeliveryAt: z.coerce.date().optional(),
  notes: z.string().max(500).default("Demo/manual shipment record"),
});
