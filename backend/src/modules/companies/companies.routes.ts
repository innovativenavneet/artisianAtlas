import type { Request, Response } from "express";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { UserRole } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { CompanyModel } from "../../models/index.ts";

const updateCompanySchema = z.object({
  name: z.string().min(2).max(160).trim().optional(),
  country: z.string().length(2).toUpperCase().optional(),
  industry: z.string().max(120).trim().optional(),
  registrationNumber: z.string().max(80).trim().optional(),
  taxId: z.string().max(80).trim().optional(),
  website: z.string().max(240).trim().optional(),
  phone: z.string().max(40).trim().optional(),
  preferredCurrency: z.string().length(3).toUpperCase().optional(),
});

export const companiesRouter = Router();

companiesRouter.use(authenticate, requireRole(UserRole.BUYER));

companiesRouter.get("/me", async (req: Request, res: Response) => {
  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(req.user!.userId),
  }).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }
  sendSuccess(res, company);
});

companiesRouter.patch(
  "/me",
  validate({ body: updateCompanySchema }),
  async (req: Request, res: Response) => {
    const company = await CompanyModel.findOneAndUpdate(
      { ownerUserId: new mongoose.Types.ObjectId(req.user!.userId) },
      { $set: req.body },
      { new: true },
    ).lean();

    if (!company) {
      throw AppError.notFound("Company");
    }
    sendSuccess(res, company);
  },
);
