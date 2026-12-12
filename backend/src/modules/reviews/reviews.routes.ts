import type { Request, Response } from "express";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { UserRole } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { objectIdSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { CompanyModel, OrderModel, ReviewModel } from "../../models/index.ts";
import { recordAuditLog } from "../audit/audit.service.ts";

const createReviewSchema = z.object({
  orderId: objectIdSchema,
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(3).max(160).trim(),
  comment: z.string().min(10).max(2500).trim(),
  photos: z.array(z.url()).max(6).default([]),
});

const listReviewsQuerySchema = z.object({
  artisanProfileId: objectIdSchema.optional(),
  orderId: objectIdSchema.optional(),
});

export const reviewsRouter = Router();

reviewsRouter.get(
  "/",
  validate({ query: listReviewsQuerySchema }),
  async (req: Request, res: Response) => {
    const { artisanProfileId, orderId } = (req.validatedQuery ?? {}) as {
      artisanProfileId?: string;
      orderId?: string;
    };
    const filter: Record<string, unknown> = {};
    if (artisanProfileId) filter.artisanProfileId = new mongoose.Types.ObjectId(artisanProfileId);
    if (orderId) filter.orderId = new mongoose.Types.ObjectId(orderId);

    const items = await ReviewModel.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    sendSuccess(res, items);
  },
);

reviewsRouter.post(
  "/",
  authenticate,
  requireRole(UserRole.BUYER),
  validate({ body: createReviewSchema }),
  async (req: Request, res: Response) => {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(req.user!.userId),
    }).lean();
    if (!company) {
      throw AppError.notFound("Company");
    }

    const order = await OrderModel.findById(req.body.orderId).lean();
    if (!order) {
      throw AppError.notFound("Order");
    }
    if (!order.buyerCompanyId.equals(company._id)) {
      throw AppError.forbidden("You can only review orders placed by your company");
    }

    const review = await ReviewModel.findOneAndUpdate(
      { orderId: order._id, buyerCompanyId: company._id },
      {
        $set: {
          reviewerUserId: new mongoose.Types.ObjectId(req.user!.userId),
          artisanProfileId: order.artisanProfileId ?? null,
          rating: req.body.rating,
          title: req.body.title,
          comment: req.body.comment,
          photos: req.body.photos,
        },
      },
      { upsert: true, new: true },
    ).lean();

    await recordAuditLog({
      actorUserId: req.user!.userId,
      actorRole: req.user!.role,
      action: "ORDER_REVIEW_SUBMITTED",
      entityType: "Review",
      entityId: review._id.toString(),
      metadata: { orderId: order._id.toString(), rating: req.body.rating },
      requestId: String(req.id),
    });

    sendSuccess(res, review, {}, 201);
  },
);
