import mongoose from "mongoose";
import { AuditLogModel } from "../../models/index.ts";

export interface AuditInput {
  actorUserId?: string | null;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  requestId?: string;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  await AuditLogModel.create({
    actorUserId:
      input.actorUserId && mongoose.Types.ObjectId.isValid(input.actorUserId)
        ? new mongoose.Types.ObjectId(input.actorUserId)
        : null,
    actorRole: input.actorRole ?? "SYSTEM",
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    metadata: input.metadata ?? {},
    requestId: input.requestId ?? null,
  });
}
