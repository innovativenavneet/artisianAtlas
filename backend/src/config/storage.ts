import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "./env.ts";
import { logger } from "./logger.ts";

export interface StoredFile {
  url: string;
  key: string;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  provider: "local" | "cloudinary";
}

export interface StorageAdapter {
  saveFile(input: {
    buffer: Buffer;
    mimeType: string;
    originalName: string;
    folder?: string;
  }): Promise<StoredFile>;
}

const UPLOAD_DIR = process.env.VERCEL
  ? "/tmp/uploads"
  : fileURLToPath(new URL("../../uploads", import.meta.url));

class LocalStorageAdapter implements StorageAdapter {
  async saveFile(input: {
    buffer: Buffer;
    mimeType: string;
    originalName: string;
    folder?: string;
  }): Promise<StoredFile> {
    const safeFolder = (input.folder ?? "general").replace(/[^a-zA-Z0-9_-]/g, "");
    const targetDir = path.join(UPLOAD_DIR, safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const ext = path.extname(input.originalName).replace(/[^a-zA-Z0-9.]/g, "");
    const fileKey = `${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(targetDir, fileKey);
    await fs.writeFile(fullPath, input.buffer);

    return {
      url: `${env.API_BASE_URL}/uploads/${safeFolder}/${fileKey}`,
      key: `${safeFolder}/${fileKey}`,
      mimeType: input.mimeType,
      originalName: input.originalName,
      sizeBytes: input.buffer.byteLength,
      provider: "local",
    };
  }
}

class CloudinaryStorageAdapter implements StorageAdapter {
  private readonly fallback = new LocalStorageAdapter();

  async saveFile(input: {
    buffer: Buffer;
    mimeType: string;
    originalName: string;
    folder?: string;
  }): Promise<StoredFile> {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      return this.fallback.saveFile(input);
    }

    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = `globalcraft/${input.folder ?? "general"}`;
      const signaturePayload = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
      const signature = crypto.createHash("sha1").update(signaturePayload).digest("hex");

      const form = new FormData();
      const blob = new Blob([new Uint8Array(input.buffer)], { type: input.mimeType });
      form.append("file", blob, input.originalName);
      form.append("api_key", env.CLOUDINARY_API_KEY);
      form.append("timestamp", String(timestamp));
      form.append("folder", folder);
      form.append("signature", signature);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/auto/upload`,
        {
          method: "POST",
          body: form,
        },
      );

      if (!response.ok) {
        throw new Error(`Cloudinary upload failed with status ${response.status}`);
      }

      const payload = (await response.json()) as {
        secure_url: string;
        public_id: string;
      };

      return {
        url: payload.secure_url,
        key: payload.public_id,
        mimeType: input.mimeType,
        originalName: input.originalName,
        sizeBytes: input.buffer.byteLength,
        provider: "cloudinary",
      };
    } catch (error) {
      logger.warn({ error }, "Cloudinary upload failed, falling back to local storage");
      return this.fallback.saveFile(input);
    }
  }
}

export function getUploadRootDir(): string {
  return UPLOAD_DIR;
}

export const storageAdapter: StorageAdapter =
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ? new CloudinaryStorageAdapter()
    : new LocalStorageAdapter();
