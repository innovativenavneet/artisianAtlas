import { app } from "./app.ts";
import { connectDatabase, disconnectDatabase } from "./config/database.ts";
import { env } from "./config/env.ts";
import { logger } from "./config/logger.ts";

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "HTTP server listening");
});

async function start(): Promise<void> {
  await connectDatabase();
  logger.info("Database connected");
}

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "Shutting down");
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

void start().catch((error: unknown) => {
  logger.fatal({ error }, "Failed to start server");
  process.exit(1);
});

