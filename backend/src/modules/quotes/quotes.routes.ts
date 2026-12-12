import type { Request, Response } from "express";
import { Router } from "express";
import { UserRole } from "../../common/constants/enums.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { declineQuoteSchema, listQuotesQuerySchema } from "./quotes.schemas.ts";
import {
  acceptQuote,
  declineQuote,
  getQuoteById,
  listQuotes,
  submitQuoteToBuyer,
} from "./quotes.service.ts";

export const quotesRouter = Router();

quotesRouter.use(authenticate);

quotesRouter.get(
  "/",
  requireRole(UserRole.BUYER, UserRole.ADMIN),
  validate({ query: listQuotesQuerySchema }),
  async (req: Request, res: Response) => {
    const query = req.validatedQuery as {
      page: number;
      limit: number;
      sourcingRequestId?: string;
      status?: string;
    };
    const result = await listQuotes(req.user!, query);
    sendSuccess(res, result.items, { ...result.meta });
  },
);

quotesRouter.get(
  "/:id",
  requireRole(UserRole.BUYER, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const quote = await getQuoteById(req.user!, id);
    sendSuccess(res, quote);
  },
);

quotesRouter.post(
  "/:id/submit",
  requireRole(UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const quote = await submitQuoteToBuyer(req.user!, id, String(req.id));
    sendSuccess(res, quote);
  },
);

quotesRouter.post(
  "/:id/accept",
  requireRole(UserRole.BUYER),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const result = await acceptQuote(req.user!, id, String(req.id));
    sendSuccess(res, result);
  },
);

quotesRouter.post(
  "/:id/decline",
  requireRole(UserRole.BUYER),
  validate({ params: idParamSchema, body: declineQuoteSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const quote = await declineQuote(req.user!, id, req.body?.reason, String(req.id));
    sendSuccess(res, quote);
  },
);
