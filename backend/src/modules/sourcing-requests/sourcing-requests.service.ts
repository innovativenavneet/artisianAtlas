import mongoose from "mongoose";
import { SourcingRequestStatus, UserRole } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { buildPaginationMeta } from "../../common/pagination/pagination.ts";
import { normalizeCurrency } from "../../common/utils/currency.ts";
import {
  ArtisanProfileModel,
  CompanyModel,
  SourcingRequestModel,
} from "../../models/index.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import { createNotification } from "../notifications/notifications.service.ts";

export async function createSourcingRequest(
  actor: AuthenticatedUser,
  body: Record<string, unknown>,
  requestId?: string,
) {
  const company = await CompanyModel.findOne({
    ownerUserId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();
  if (!company) {
    throw AppError.badRequest("Buyer company profile not found");
  }

  const currency = normalizeCurrency(String(body.currency ?? "USD"));
  const request = await SourcingRequestModel.create({
    ...body,
    currency,
    buyerCompanyId: company._id,
    requesterUserId: new mongoose.Types.ObjectId(actor.userId),
    status: SourcingRequestStatus.OPEN,
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "SOURCING_REQUEST_CREATED",
    entityType: "SourcingRequest",
    entityId: request._id.toString(),
    requestId,
  });

  return request.toObject();
}

export async function listSourcingRequests(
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
      throw AppError.notFound("Company");
    }
    filter.buyerCompanyId = company._id;
  } else if (actor.role === UserRole.ARTISAN) {
    const artisan = await ArtisanProfileModel.findOne({
      userId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!artisan) {
      return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
    }
    filter.assignedArtisanId = artisan._id;
  }

  const [items, total] = await Promise.all([
    SourcingRequestModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    SourcingRequestModel.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getSourcingRequestById(actor: AuthenticatedUser, id: string) {
  const reqDoc = await SourcingRequestModel.findById(id).lean();
  if (!reqDoc) {
    throw AppError.notFound("SourcingRequest");
  }

  if (actor.role === UserRole.BUYER) {
    const company = await CompanyModel.findOne({
      ownerUserId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!company || !reqDoc.buyerCompanyId.equals(company._id)) {
      throw AppError.forbidden("You cannot access another company's sourcing request");
    }
  } else if (actor.role === UserRole.ARTISAN) {
    const artisan = await ArtisanProfileModel.findOne({
      userId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (
      !artisan ||
      !reqDoc.assignedArtisanId ||
      !reqDoc.assignedArtisanId.equals(artisan._id)
    ) {
      throw AppError.forbidden("This sourcing request is not assigned to you");
    }
  }

  return reqDoc;
}

export async function assignArtisanToRequest(
  actor: AuthenticatedUser,
  sourcingRequestId: string,
  artisanProfileId: string,
  requestId?: string,
) {
  const [reqDoc, artisan] = await Promise.all([
    SourcingRequestModel.findById(sourcingRequestId),
    ArtisanProfileModel.findById(artisanProfileId).lean(),
  ]);

  if (!reqDoc) {
    throw AppError.notFound("SourcingRequest");
  }
  if (!artisan) {
    throw AppError.notFound("ArtisanProfile");
  }

  reqDoc.assignedArtisanId = artisan._id;
  if (reqDoc.status === SourcingRequestStatus.OPEN) {
    reqDoc.status = SourcingRequestStatus.ASSIGNED;
  }
  await reqDoc.save();

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "SOURCING_REQUEST_ASSIGNED",
    entityType: "SourcingRequest",
    entityId: reqDoc._id.toString(),
    metadata: { artisanProfileId },
    requestId,
  });

  await createNotification({
    recipientUserId: artisan.userId.toString(),
    type: "SOURCING_ASSIGNED",
    title: "New Sourcing Request Assigned",
    body: `You have been assigned sourcing request "${reqDoc.title}".`,
    metadata: { sourcingRequestId: reqDoc._id.toString() },
  });

  return reqDoc.toObject();
}
