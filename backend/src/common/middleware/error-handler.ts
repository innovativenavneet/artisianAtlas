import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../../config/env.ts";
import { logger } from "../../config/logger.ts";
import { AppError } from "../errors/app-error.ts";

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} not found`,
      details: [],
    },
  });
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  void _next;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details ?? [],
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
          code: issue.code,
        })),
      },
    });
    return;
  }

  // Handle Mongoose duplicate key error cleanly
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === 11000
  ) {
    res.status(409).json({
      error: {
        code: "CONFLICT",
        message: "Duplicate record violates a unique constraint",
        details: [],
      },
    });
    return;
  }

  // Handle Multer / payload size / JSON parse errors
  if (err instanceof SyntaxError && "status" in err) {
    res.status(400).json({
      error: {
        code: "BAD_REQUEST",
        message: "Malformed JSON request body",
        details: [],
      },
    });
    return;
  }

  logger.error(
    {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl,
      err: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : err,
    },
    "Unhandled application error",
  );

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message:
        env.NODE_ENV === "production"
          ? "An unexpected internal error occurred"
          : err instanceof Error
            ? err.message
            : "An unexpected internal error occurred",
      details: [],
    },
  });
}
