import mongoose from "mongoose";
import { UserRole } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { buildPaginationMeta } from "../../common/pagination/pagination.ts";
import { normalizeCurrency } from "../../common/utils/currency.ts";
import type { AuthenticatedUser } from "../../types/express.d.ts";
import { ArtisanProfileModel, ProductModel } from "../../models/index.ts";
import { recordAuditLog } from "../audit/audit.service.ts";

export async function listProducts(query: {
  page: number;
  limit: number;
  category?: string;
  search?: string;
  artisanProfileId?: string;
  includeInactive?: boolean;
}) {
  const filter: Record<string, unknown> = {};
  if (!query.includeInactive) {
    filter.active = true;
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.artisanProfileId) {
    filter.artisanProfileId = new mongoose.Types.ObjectId(query.artisanProfileId);
  }
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: "i" } },
      { description: { $regex: query.search, $options: "i" } },
      { category: { $regex: query.search, $options: "i" } },
    ];
  }

  const [items, total] = await Promise.all([
    ProductModel.find(filter)
      .populate("artisanProfileId", "businessName location verificationStatus leadTimeDays")
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    ProductModel.countDocuments(filter),
  ]);

  const formattedItems = items.map((item) => {
    const populated = item.artisanProfileId as unknown as
      | {
          _id: mongoose.Types.ObjectId;
          businessName?: string;
          location?: string;
          verificationStatus?: string;
          leadTimeDays?: number;
        }
      | mongoose.Types.ObjectId;
    if (populated && typeof populated === "object" && "businessName" in populated) {
      return {
        ...item,
        artisanProfileId: populated._id,
        artisan: populated,
      };
    }
    return item;
  });

  return {
    items: formattedItems,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getProductById(productId: string) {
  const product = await ProductModel.findById(productId)
    .populate("artisanProfileId", "businessName location verificationStatus leadTimeDays craftSpecialties description")
    .lean();
  if (!product) {
    throw AppError.notFound("Product");
  }
  const populated = product.artisanProfileId as unknown as
    | {
        _id: mongoose.Types.ObjectId;
        businessName?: string;
        location?: string;
      }
    | mongoose.Types.ObjectId;
  if (populated && typeof populated === "object" && "businessName" in populated) {
    return {
      ...product,
      artisanProfileId: populated._id,
      artisan: populated,
    };
  }
  return product;
}

export async function createProduct(
  actor: AuthenticatedUser,
  body: Record<string, unknown>,
  requestId?: string,
) {
  let targetArtisanId: mongoose.Types.ObjectId;

  if (actor.role === UserRole.ARTISAN) {
    const profile = await ArtisanProfileModel.findOne({
      userId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!profile) {
      throw AppError.badRequest("Create an artisan profile before listing products");
    }
    targetArtisanId = profile._id;
  } else {
    if (!body.artisanProfileId || typeof body.artisanProfileId !== "string") {
      throw AppError.badRequest("artisanProfileId is required when admin creates a product");
    }
    const profile = await ArtisanProfileModel.findById(body.artisanProfileId).lean();
    if (!profile) {
      throw AppError.notFound("ArtisanProfile");
    }
    targetArtisanId = profile._id;
  }

  const currency = normalizeCurrency(String(body.currency ?? "USD"));
  const product = await ProductModel.create({
    ...body,
    currency,
    artisanProfileId: targetArtisanId,
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: product._id.toString(),
    requestId,
  });

  return product.toObject();
}

export async function updateProduct(
  actor: AuthenticatedUser,
  productId: string,
  body: Record<string, unknown>,
  requestId?: string,
) {
  const product = await ProductModel.findById(productId);
  if (!product) {
    throw AppError.notFound("Product");
  }

  if (actor.role === UserRole.ARTISAN) {
    const profile = await ArtisanProfileModel.findOne({
      userId: new mongoose.Types.ObjectId(actor.userId),
    }).lean();
    if (!profile || !product.artisanProfileId.equals(profile._id)) {
      throw AppError.forbidden("You can only modify your own products");
    }
  } else if (actor.role !== UserRole.ADMIN) {
    throw AppError.forbidden();
  }

  if (body.currency) {
    body.currency = normalizeCurrency(String(body.currency));
  }

  Object.assign(product, body);
  await product.save();

  await recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: product._id.toString(),
    requestId,
  });

  return product.toObject();
}

export async function deactivateProduct(
  actor: AuthenticatedUser,
  productId: string,
  requestId?: string,
) {
  return updateProduct(actor, productId, { active: false }, requestId);
}
