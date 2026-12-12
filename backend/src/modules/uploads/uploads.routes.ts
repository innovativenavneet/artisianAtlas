import type { Request, Response } from "express";
import { Router } from "express";
import multer from "multer";
import { AppError } from "../../common/errors/app-error.ts";
import { authenticate } from "../../common/middleware/auth.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { storageAdapter } from "../../config/storage.ts";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(AppError.badRequest(`Unsupported file MIME type: ${file.mimetype}`));
      return;
    }
    cb(null, true);
  },
});

export const uploadsRouter = Router();

uploadsRouter.post(
  "/",
  authenticate,
  upload.single("file"),
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw AppError.badRequest("Multipart file field 'file' is required");
    }
    const folder =
      typeof req.body?.folder === "string" ? req.body.folder : "attachments";
    const stored = await storageAdapter.saveFile({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
      folder,
    });
    sendSuccess(res, stored, {}, 201);
  },
);
