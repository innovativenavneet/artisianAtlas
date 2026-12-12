import type { Request, Response } from "express";
import { Router } from "express";
import { UserRole } from "../../common/constants/enums.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { createQuoteSchema } from "../quotes/quotes.schemas.ts";
import { createQuoteForRequest } from "../quotes/quotes.service.ts";
import {
  assignArtisanSchema,
  createSourcingRequestSchema,
  listSourcingRequestsQuerySchema,
} from "./sourcing-requests.schemas.ts";
import {
  assignArtisanToRequest,
  createSourcingRequest,
  getSourcingRequestById,
  listSourcingRequests,
} from "./sourcing-requests.service.ts";

export const sourcingRequestsRouter = Router();

sourcingRequestsRouter.use(authenticate);

sourcingRequestsRouter.post(
  "/",
  requireRole(UserRole.BUYER),
  validate({ body: createSourcingRequestSchema }),
  async (req: Request, res: Response) => {
    const created = await createSourcingRequest(req.user!, req.body, String(req.id));
    sendSuccess(res, created, {}, 201);
  },
);

sourcingRequestsRouter.get(
  "/",
  requireRole(UserRole.BUYER, UserRole.ARTISAN, UserRole.ADMIN),
  validate({ query: listSourcingRequestsQuerySchema }),
  async (req: Request, res: Response) => {
    const query = req.validatedQuery as { page: number; limit: number; status?: string };
    const result = await listSourcingRequests(req.user!, query);
    sendSuccess(res, result.items, { ...result.meta });
  },
);

sourcingRequestsRouter.get(
  "/:id",
  requireRole(UserRole.BUYER, UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const item = await getSourcingRequestById(req.user!, id);
    sendSuccess(res, item);
  },
);

sourcingRequestsRouter.patch(
  "/:id/assign",
  requireRole(UserRole.ADMIN),
  validate({ params: idParamSchema, body: assignArtisanSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const updated = await assignArtisanToRequest(
      req.user!,
      id,
      req.body.artisanProfileId,
      String(req.id),
    );
    sendSuccess(res, updated);
  },
);

sourcingRequestsRouter.post(
  "/:id/quotes",
  requireRole(UserRole.ADMIN),
  validate({ params: idParamSchema, body: createQuoteSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const quote = await createQuoteForRequest(req.user!, id, req.body, String(req.id));
    sendSuccess(res, quote, {}, 201);
  },
);
