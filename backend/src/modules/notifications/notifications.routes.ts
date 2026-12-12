import type { Request, Response } from "express";
import { Router } from "express";
import { authenticate } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { paginationQuerySchema } from "../../common/pagination/pagination.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import {
  listUserNotifications,
  markNotificationRead,
} from "./notifications.service.ts";

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

notificationsRouter.get(
  "/",
  validate({ query: paginationQuerySchema }),
  async (req: Request, res: Response) => {
    const query = (req.validatedQuery ?? { page: 1, limit: 20 }) as {
      page: number;
      limit: number;
    };
    const result = await listUserNotifications(req.user!.userId, query.page, query.limit);
    sendSuccess(res, result.items, { ...result.meta });
  },
);

notificationsRouter.patch(
  "/:id/read",
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const notification = await markNotificationRead(req.user!.userId, id);
    sendSuccess(res, notification);
  },
);
