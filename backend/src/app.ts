import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { pinoHttp } from "pino-http";
import { errorHandler, notFoundHandler } from "./common/middleware/error-handler.ts";
import { apiRateLimiter } from "./common/middleware/rate-limit.ts";
import { requestIdMiddleware } from "./common/middleware/request-id.ts";
import { connectDatabase } from "./config/database.ts";
import { env, envConfigError } from "./config/env.ts";
import { logger } from "./config/logger.ts";
import { getUploadRootDir } from "./config/storage.ts";
import { openApiSpec } from "./docs/openapi.ts";
import { adminRouter } from "./modules/admin/admin.routes.ts";
import { artisansRouter } from "./modules/artisan-profiles/artisan-profiles.routes.ts";
import { assistantRouter } from "./modules/assistant/assistant.routes.ts";
import { authRouter } from "./modules/auth/auth.routes.ts";
import { billingRouter } from "./modules/billing/billing.routes.ts";
import { companiesRouter } from "./modules/companies/companies.routes.ts";
import { notificationsRouter } from "./modules/notifications/notifications.routes.ts";
import { milestonesRouter, ordersRouter } from "./modules/orders/orders.routes.ts";
import { invoicesRouter, orderPaymentsRouter } from "./modules/payments/payments.routes.ts";
import { productsRouter } from "./modules/products/products.routes.ts";
import { quotesRouter } from "./modules/quotes/quotes.routes.ts";
import { reviewsRouter } from "./modules/reviews/reviews.routes.ts";
import { sourcingRequestsRouter } from "./modules/sourcing-requests/sourcing-requests.routes.ts";
import { uploadsRouter } from "./modules/uploads/uploads.routes.ts";
import { webhooksRouter } from "./modules/webhooks/webhooks.routes.ts";

export const app = express();

app.set("trust proxy", 1);

const allowedOrigins = env.CORS_ORIGINS
  ? env.CORS_ORIGINS.split(",").map((s) => s.trim())
  : [env.FRONTEND_URL];

app.use(
  helmet({
    contentSecurityPolicy: false,
  }),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        (process.env.VERCEL && origin.endsWith(".vercel.app"))
      ) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(requestIdMiddleware);

// Mount Stripe webhook raw body parser BEFORE express.json()
app.use(
  "/api/v1/webhooks/stripe",
  express.raw({ type: "application/json", limit: "2mb" }),
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => req.id,
  }),
);
app.use(apiRateLimiter);

app.use("/uploads", express.static(getUploadRootDir()));

const healthHandler = (_request: express.Request, response: express.Response) => {
  response.status(envConfigError ? 503 : 200).json({
    data: {
      status: envConfigError ? "misconfigured" : "ok",
      service: "artisan-atlas-backend",
      stripeApiVersion: env.STRIPE_API_VERSION,
      ...(envConfigError ? { configError: envConfigError } : {}),
    },
    meta: {},
  });
};

const readyHandler = (_request: express.Request, response: express.Response) => {
  const ready = mongoose.connection.readyState === 1;
  response.status(ready ? 200 : 503).json({
    data: {
      status: ready ? "ready" : "not_ready",
      database: ready ? "connected" : "disconnected",
    },
    meta: {},
  });
};

app.get("/health", healthHandler);
app.get("/api/v1/health", healthHandler);

if (process.env.VERCEL) {
  app.use(async (req, _res, next) => {
    if (req.path === "/openapi.json" || req.path.startsWith("/docs")) {
      return next();
    }
    try {
      await connectDatabase();
      return next();
    } catch (err) {
      return next(err);
    }
  });
}

app.get("/ready", readyHandler);
app.get("/api/v1/ready", readyHandler);

app.get("/openapi.json", (_req, res) => {
  res.json(openApiSpec);
});
app.get("/docs", (_req, res) => {
  res.type("html").send(`<!doctype html>
<html>
  <head>
    <title>Artisan Atlas API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>window.ui = SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui' });</script>
  </body>
</html>`);
});

if (envConfigError) {
  app.use("/api/v1", (_req, res) => {
    res.status(503).json({
      error: {
        code: "CONFIG_ERROR",
        message: envConfigError,
        details: [],
      },
    });
  });
}

const v1 = express.Router();
v1.use("/auth", authRouter);
v1.use("/companies", companiesRouter);
v1.use("/artisans", artisansRouter);
v1.use("/products", productsRouter);
v1.use("/uploads", uploadsRouter);
v1.use("/sourcing-requests", sourcingRequestsRouter);
v1.use("/quotes", quotesRouter);
v1.use("/orders", ordersRouter);
v1.use("/orders", orderPaymentsRouter);
v1.use("/milestones", milestonesRouter);
v1.use("/invoices", invoicesRouter);
v1.use("/billing", billingRouter);
v1.use("/admin", adminRouter);
v1.use("/notifications", notificationsRouter);
v1.use("/reviews", reviewsRouter);
v1.use("/assistant", assistantRouter);
v1.use("/webhooks", webhooksRouter);

app.use("/api/v1", v1);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
