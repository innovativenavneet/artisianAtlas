import mongoose from "mongoose";
import { emailAdapter } from "../../config/email.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { buildPaginationMeta } from "../../common/pagination/pagination.ts";
import { NotificationModel, UserModel } from "../../models/index.ts";

export interface CreateNotificationInput {
  recipientUserId: string;
  type: string;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
  sendEmail?: boolean;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  const doc = await NotificationModel.create({
    recipientUserId: new mongoose.Types.ObjectId(input.recipientUserId),
    type: input.type,
    title: input.title,
    body: input.body,
    metadata: input.metadata ?? {},
  });

  if (input.sendEmail) {
    const user = await UserModel.findById(input.recipientUserId).lean();
    if (user?.email) {
      await emailAdapter.send({
        to: user.email,
        subject: `[GlobalCraft TradeDesk] ${input.title}`,
        text: input.body,
      });
    }
  }

  void doc;
}

export async function listUserNotifications(
  userId: string,
  page: number,
  limit: number,
) {
  const filter = { recipientUserId: new mongoose.Types.ObjectId(userId) };
  const [items, total] = await Promise.all([
    NotificationModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    NotificationModel.countDocuments(filter),
  ]);
  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const updated = await NotificationModel.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(notificationId),
      recipientUserId: new mongoose.Types.ObjectId(userId),
    },
    { $set: { readAt: new Date() } },
    { new: true },
  ).lean();

  if (!updated) {
    throw AppError.notFound("Notification");
  }
  return updated;
}
