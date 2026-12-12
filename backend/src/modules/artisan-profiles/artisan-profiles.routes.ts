import type { Request, Response } from "express";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { UserRole } from "../../common/constants/enums.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import {
  buildPaginationMeta,
  paginationQuerySchema,
} from "../../common/pagination/pagination.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { ArtisanProfileModel } from "../../models/index.ts";

const upsertArtisanSchema = z.object({
  businessName: z.string().min(2).max(160).trim(),
  location: z.string().min(2).max(160).trim(),
  craftSpecialties: z.array(z.string().min(1).max(80)).default([]),
  description: z.string().max(2000).trim().default(""),
  leadTimeDays: z.coerce.number().int().min(1).max(365).default(30),
});

export const artisansRouter = Router();

artisansRouter.get(
  "/",
  authenticate,
  requireRole(UserRole.BUYER, UserRole.ADMIN),
  validate({ query: paginationQuerySchema }),
  async (req: Request, res: Response) => {
    const { page, limit } = (req.validatedQuery ?? { page: 1, limit: 20 }) as {
      page: number;
      limit: number;
    };
    const [items, total] = await Promise.all([
      ArtisanProfileModel.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ArtisanProfileModel.countDocuments(),
    ]);
    sendSuccess(res, items, { ...buildPaginationMeta(page, limit, total) });
  },
);

artisansRouter.post(
  "/profile",
  authenticate,
  requireRole(UserRole.ARTISAN),
  validate({ body: upsertArtisanSchema }),
  async (req: Request, res: Response) => {
    const profile = await ArtisanProfileModel.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(req.user!.userId) },
      {
        $set: req.body,
        $setOnInsert: { userId: new mongoose.Types.ObjectId(req.user!.userId) },
      },
      { upsert: true, new: true },
    ).lean();
    sendSuccess(res, profile);
  },
);
