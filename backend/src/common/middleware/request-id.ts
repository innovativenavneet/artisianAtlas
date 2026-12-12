import type { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incoming = req.header("x-request-id");
  const requestId = incoming && incoming.trim().length > 0 ? incoming : crypto.randomUUID();
  req.id = requestId;
  res.setHeader("x-request-id", requestId);
  next();
}
