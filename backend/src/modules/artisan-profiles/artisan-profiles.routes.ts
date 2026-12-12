import type { Request, Response } from "express";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { UserRole } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import {
  buildPaginationMeta,
  paginationQuerySchema,
} from "../../common/pagination/pagination.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { ArtisanProfileModel, ProductModel, ReviewModel } from "../../models/index.ts";

const listArtisansQuerySchema = paginationQuerySchema.extend({
  specialty: z.string().trim().optional(),
  search: z.string().trim().optional(),
});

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
  validate({ query: listArtisansQuerySchema }),
  async (req: Request, res: Response) => {
    const { page, limit, specialty, search } = (req.validatedQuery ?? {
      page: 1,
      limit: 20,
    }) as {
      page: number;
      limit: number;
      specialty?: string;
      search?: string;
    };

    const filter: Record<string, unknown> = {};
    if (specialty) {
      filter.craftSpecialties = { $regex: specialty, $options: "i" };
    }
    if (search) {
      filter.$or = [
        { businessName: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { craftSpecialties: { $regex: search, $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      ArtisanProfileModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ArtisanProfileModel.countDocuments(filter),
    ]);
    sendSuccess(res, items, { ...buildPaginationMeta(page, limit, total) });
  },
);

artisansRouter.get(
  "/me",
  authenticate,
  requireRole(UserRole.ARTISAN),
  async (req: Request, res: Response) => {
    const profile = await ArtisanProfileModel.findOne({
      userId: new mongoose.Types.ObjectId(req.user!.userId),
    }).lean();
    if (!profile) {
      throw AppError.notFound("ArtisanProfile");
    }
    sendSuccess(res, profile);
  },
);

artisansRouter.get(
  "/:id",
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const profile = await ArtisanProfileModel.findById(id).lean();
    if (!profile) {
      throw AppError.notFound("ArtisanProfile");
    }
    const [products, reviews] = await Promise.all([
      ProductModel.find({ artisanProfileId: profile._id, active: true })
        .sort({ createdAt: -1 })
        .lean(),
      ReviewModel.find({ artisanProfileId: profile._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);
    sendSuccess(res, { ...profile, products, reviews });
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
