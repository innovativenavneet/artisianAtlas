import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.ts";
import type { UserRole } from "../constants/enums.ts";
import { AppError } from "../errors/app-error.ts";

interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  companyId?: string;
  artisanProfileId?: string;
  type: "access";
}

function extractBearerToken(req: Request): string | null {
  const header = req.header("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
    return null;
  }
  return token;
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    if (decoded.type !== "access" || !decoded.sub || !decoded.role) {
      throw AppError.unauthorized("Invalid access token");
    }
    return decoded;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw AppError.unauthorized("Invalid or expired access token");
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    next(AppError.unauthorized("Missing Bearer access token"));
    return;
  }
  const payload = verifyAccessToken(token);
  req.user = {
    userId: payload.sub,
    email: payload.email,
    role: payload.role,
    companyId: payload.companyId,
    artisanProfileId: payload.artisanProfileId,
  };
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthorized());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(
        AppError.forbidden(
          `Role ${req.user.role} is not authorized to access this resource`,
        ),
      );
      return;
    }
    next();
  };
}
