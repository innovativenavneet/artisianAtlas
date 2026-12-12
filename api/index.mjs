import { app } from "../backend/dist/app.js";
import { connectDatabase } from "../backend/dist/config/database.js";

export default async function handler(req, res) {
  const url = req.url || "";
  if (!url.startsWith("/health") && !url.startsWith("/api/v1/health") && !url.startsWith("/openapi.json")) {
    await connectDatabase();
  }
  return app(req, res);
}
