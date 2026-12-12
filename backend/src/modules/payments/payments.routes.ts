import type { Request, Response } from "express";
import { Router } from "express";
import { UserRole } from "../../common/constants/enums.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import { createOrderInvoice, getInvoiceById } from "../invoices/invoices.service.ts";
import {
  createOrderInvoiceSchema,
  depositCheckoutSchema,
} from "./payments.schemas.ts";
import {
  createDepositCheckoutSession,
  listOrderPayments,
} from "./payments.service.ts";

export const orderPaymentsRouter = Router();
export const invoicesRouter = Router();

orderPaymentsRouter.use(authenticate);
invoicesRouter.use(authenticate);

orderPaymentsRouter.post(
  "/:id/deposit-checkout",
  requireRole(UserRole.BUYER),
  validate({ params: idParamSchema, body: depositCheckoutSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const result = await createDepositCheckoutSession(req.user!, id, req.body, String(req.id));
    sendSuccess(res, result, {}, 201);
  },
);

orderPaymentsRouter.post(
  "/:id/invoices",
  requireRole(UserRole.ADMIN),
  validate({ params: idParamSchema, body: createOrderInvoiceSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const result = await createOrderInvoice(req.user!, id, req.body, String(req.id));
    sendSuccess(
      res,
      result.invoice,
      { deduplicated: result.deduplicated },
      result.deduplicated ? 200 : 201,
    );
  },
);

orderPaymentsRouter.get(
  "/:id/payments",
  requireRole(UserRole.BUYER, UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const payments = await listOrderPayments(req.user!, id);
    sendSuccess(res, payments);
  },
);

invoicesRouter.get(
  "/:id",
  requireRole(UserRole.BUYER, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const invoice = await getInvoiceById(req.user!, id);
    sendSuccess(res, invoice);
  },
);
