import type { Request, Response } from "express";
import { Router } from "express";
import { OrderStatus, UserRole } from "../../common/constants/enums.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import {
  addMilestoneMediaSchema,
  createMilestoneSchema,
  createShipmentSchema,
  listOrdersQuerySchema,
  updateMilestoneSchema,
  updateOrderStatusSchema,
} from "./orders.schemas.ts";
import {
  acceptOrderFulfilment,
  addMilestoneMedia,
  addOrderMilestone,
  addOrderShipment,
  confirmOrderDelivery,
  getOrderDetail,
  getOrderTimeline,
  listOrders,
  transitionOrderStatus,
  updateMilestone,
} from "./orders.service.ts";

export const ordersRouter = Router();
export const milestonesRouter = Router();

ordersRouter.use(authenticate);
milestonesRouter.use(authenticate);

ordersRouter.get(
  "/",
  requireRole(UserRole.BUYER, UserRole.ARTISAN, UserRole.ADMIN),
  validate({ query: listOrdersQuerySchema }),
  async (req: Request, res: Response) => {
    const query = req.validatedQuery as { page: number; limit: number; status?: string };
    const result = await listOrders(req.user!, query);
    sendSuccess(res, result.items, { ...result.meta });
  },
);

ordersRouter.get(
  "/:id",
  requireRole(UserRole.BUYER, UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const order = await getOrderDetail(req.user!, id);
    sendSuccess(res, order);
  },
);

ordersRouter.post(
  "/:id/accept",
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const order = await acceptOrderFulfilment(req.user!, id, String(req.id));
    sendSuccess(res, order);
  },
);

ordersRouter.patch(
  "/:id/status",
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema, body: updateOrderStatusSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const order = await transitionOrderStatus(
      req.user!,
      id,
      req.body.status as OrderStatus,
      req.body.reason,
      String(req.id),
    );
    sendSuccess(res, order);
  },
);

ordersRouter.post(
  "/:id/milestones",
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema, body: createMilestoneSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const milestone = await addOrderMilestone(req.user!, id, req.body, String(req.id));
    sendSuccess(res, milestone, {}, 201);
  },
);

ordersRouter.post(
  "/:id/shipments",
  requireRole(UserRole.ADMIN),
  validate({ params: idParamSchema, body: createShipmentSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const shipment = await addOrderShipment(req.user!, id, req.body, String(req.id));
    sendSuccess(res, shipment, {}, 201);
  },
);

ordersRouter.get(
  "/:id/timeline",
  requireRole(UserRole.BUYER, UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const timeline = await getOrderTimeline(req.user!, id);
    sendSuccess(res, timeline);
  },
);

ordersRouter.post(
  "/:id/confirm-delivery",
  requireRole(UserRole.BUYER),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const order = await confirmOrderDelivery(req.user!, id, String(req.id));
    sendSuccess(res, order);
  },
);

milestonesRouter.patch(
  "/:id",
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema, body: updateMilestoneSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const milestone = await updateMilestone(req.user!, id, req.body, String(req.id));
    sendSuccess(res, milestone);
  },
);

milestonesRouter.post(
  "/:id/media",
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema, body: addMilestoneMediaSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const milestone = await addMilestoneMedia(req.user!, id, req.body, String(req.id));
    sendSuccess(res, milestone, {}, 201);
  },
);
