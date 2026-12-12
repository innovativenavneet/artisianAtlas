import type { IncomingMessage, ServerResponse } from "node:http";

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => unknown;

let cachedApp: RequestHandler | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (!cachedApp) {
      const mod = (await import("./app.ts")) as { default: RequestHandler };
      cachedApp = mod.default;
    }
    return cachedApp(req, res);
  } catch (err) {
    const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const stack = err instanceof Error ? err.stack : undefined;
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        error: {
          code: "SERVER_BOOT_ERROR",
          message,
          stack,
        },
      }),
    );
    return undefined;
  }
}
