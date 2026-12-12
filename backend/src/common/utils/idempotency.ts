import crypto from "node:crypto";

export function generateIdempotencyKey(prefix: string, parts: string[]): string {
  const hash = crypto
    .createHash("sha256")
    .update(parts.join(":"))
    .digest("hex")
    .slice(0, 24);
  return `${prefix}_${hash}`;
}
