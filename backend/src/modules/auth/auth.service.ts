import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { UserRole, UserStatus, VerificationStatus } from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";
import { env } from "../../config/env.ts";
import {
  ArtisanProfileModel,
  CompanyModel,
  RefreshTokenModel,
  UserModel,
} from "../../models/index.ts";
import { recordAuditLog } from "../audit/audit.service.ts";
import type { LoginInput, RegisterInput } from "./auth.schemas.ts";

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function parseTtlToMs(ttl: string): number {
  const match = /^(\d+)([smhd])$/.exec(ttl.trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2];
  const multiplier: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * (multiplier[unit ?? "d"] ?? 86400000);
}

async function resolveUserContext(userId: mongoose.Types.ObjectId, role: UserRole) {
  let companyId: string | undefined;
  let artisanProfileId: string | undefined;

  if (role === UserRole.BUYER) {
    const company = await CompanyModel.findOne({ ownerUserId: userId }).lean();
    if (company) companyId = company._id.toString();
  } else if (role === UserRole.ARTISAN) {
    const artisan = await ArtisanProfileModel.findOne({ userId }).lean();
    if (artisan) artisanProfileId = artisan._id.toString();
  }

  return { companyId, artisanProfileId };
}

async function issueTokenPair(user: {
  _id: mongoose.Types.ObjectId;
  email: string;
  role: UserRole;
  name: string;
}) {
  const context = await resolveUserContext(user._id, user.role);

  const accessToken = jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      companyId: context.companyId,
      artisanProfileId: context.artisanProfileId,
      type: "access",
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.ACCESS_TOKEN_TTL as SignOptions["expiresIn"] },
  );

  const rawRefresh = jwt.sign(
    {
      sub: user._id.toString(),
      jti: crypto.randomUUID(),
      type: "refresh",
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.REFRESH_TOKEN_TTL as SignOptions["expiresIn"] },
  );

  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(rawRefresh),
    expiresAt: new Date(Date.now() + parseTtlToMs(env.REFRESH_TOKEN_TTL)),
  });

  return {
    accessToken,
    refreshToken: rawRefresh,
    user: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      companyId: context.companyId ?? null,
      artisanProfileId: context.artisanProfileId ?? null,
    },
  };
}

export async function registerUser(input: RegisterInput, requestId?: string) {
  const existing = await UserModel.findOne({ email: input.email }).lean();
  if (existing) {
    throw AppError.conflict("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await UserModel.create({
    email: input.email,
    passwordHash,
    name: input.name,
    role: input.role,
    status: UserStatus.ACTIVE,
  });

  if (input.role === UserRole.BUYER) {
    await CompanyModel.create({
      ownerUserId: user._id,
      name: input.companyName!,
      country: input.country ?? "US",
    });
  } else if (input.role === UserRole.ARTISAN) {
    await ArtisanProfileModel.create({
      userId: user._id,
      businessName: input.businessName!,
      location: input.location ?? "India",
      verificationStatus: VerificationStatus.PENDING,
    });
  }

  await recordAuditLog({
    actorUserId: user._id.toString(),
    actorRole: user.role,
    action: "USER_REGISTERED",
    entityType: "User",
    entityId: user._id.toString(),
    requestId,
  });

  return issueTokenPair({
    _id: user._id,
    email: user.email,
    role: user.role as UserRole,
    name: user.name,
  });
}

export async function loginUser(input: LoginInput, requestId?: string) {
  const user = await UserModel.findOne({ email: input.email });
  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }
  if (user.status !== UserStatus.ACTIVE) {
    throw AppError.forbidden("User account is not active");
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  await recordAuditLog({
    actorUserId: user._id.toString(),
    actorRole: user.role,
    action: "USER_LOGGED_IN",
    entityType: "User",
    entityId: user._id.toString(),
    requestId,
  });

  return issueTokenPair({
    _id: user._id,
    email: user.email,
    role: user.role as UserRole,
    name: user.name,
  });
}

export async function rotateRefreshToken(rawRefreshToken: string) {
  let decoded: { sub?: string; type?: string };
  try {
    decoded = jwt.verify(rawRefreshToken, env.JWT_REFRESH_SECRET) as {
      sub?: string;
      type?: string;
    };
  } catch {
    throw AppError.unauthorized("Invalid or expired refresh token");
  }

  if (decoded.type !== "refresh" || !decoded.sub) {
    throw AppError.unauthorized("Invalid refresh token payload");
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await RefreshTokenModel.findOne({ tokenHash });
  if (!stored) {
    throw AppError.unauthorized("Refresh token not recognized");
  }

  // Reuse detection: if already revoked, revoke all tokens for this user
  if (stored.revokedAt) {
    await RefreshTokenModel.updateMany(
      { userId: stored.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw AppError.unauthorized("Refresh token has already been used or revoked");
  }

  if (stored.expiresAt.getTime() < Date.now()) {
    throw AppError.unauthorized("Refresh token has expired");
  }

  const user = await UserModel.findById(stored.userId);
  if (!user || user.status !== UserStatus.ACTIVE) {
    throw AppError.unauthorized("User account unavailable");
  }

  const nextPair = await issueTokenPair({
    _id: user._id,
    email: user.email,
    role: user.role as UserRole,
    name: user.name,
  });

  stored.revokedAt = new Date();
  stored.replacedByTokenHash = hashToken(nextPair.refreshToken);
  await stored.save();

  return nextPair;
}

export async function revokeRefreshTokens(userId: string, rawRefreshToken?: string) {
  if (rawRefreshToken) {
    await RefreshTokenModel.updateOne(
      { userId: new mongoose.Types.ObjectId(userId), tokenHash: hashToken(rawRefreshToken) },
      { $set: { revokedAt: new Date() } },
    );
    return;
  }
  await RefreshTokenModel.updateMany(
    { userId: new mongoose.Types.ObjectId(userId), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function getCurrentUserProfile(userId: string) {
  const user = await UserModel.findById(userId).select("-passwordHash").lean();
  if (!user) {
    throw AppError.notFound("User");
  }
  const context = await resolveUserContext(user._id, user.role as UserRole);
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    companyId: context.companyId ?? null,
    artisanProfileId: context.artisanProfileId ?? null,
    createdAt: user.createdAt,
  };
}
