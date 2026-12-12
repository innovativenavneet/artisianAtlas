import type { Request, Response } from "express";
import { Router } from "express";
import { UserRole } from "../../common/constants/enums.ts";
import { authenticate, requireRole } from "../../common/middleware/auth.ts";
import { validate } from "../../common/middleware/validate.ts";
import { idParamSchema } from "../../common/utils/object-id.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from "./products.schemas.ts";
import {
  createProduct,
  deactivateProduct,
  getProductById,
  listProducts,
  updateProduct,
} from "./products.service.ts";

export const productsRouter = Router();

productsRouter.get(
  "/",
  validate({ query: listProductsQuerySchema }),
  async (req: Request, res: Response) => {
    const query = req.validatedQuery as {
      page: number;
      limit: number;
      category?: string;
      search?: string;
      artisanProfileId?: string;
      includeInactive?: boolean;
    };
    const result = await listProducts(query);
    sendSuccess(res, result.items, { ...result.meta });
  },
);

productsRouter.get(
  "/:id",
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const product = await getProductById(id);
    sendSuccess(res, product);
  },
);

productsRouter.post(
  "/",
  authenticate,
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ body: createProductSchema }),
  async (req: Request, res: Response) => {
    const product = await createProduct(req.user!, req.body, String(req.id));
    sendSuccess(res, product, {}, 201);
  },
);

productsRouter.patch(
  "/:id",
  authenticate,
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema, body: updateProductSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const product = await updateProduct(req.user!, id, req.body, String(req.id));
    sendSuccess(res, product);
  },
);

productsRouter.delete(
  "/:id",
  authenticate,
  requireRole(UserRole.ARTISAN, UserRole.ADMIN),
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const { id } = req.validatedParams as { id: string };
    const product = await deactivateProduct(req.user!, id, String(req.id));
    sendSuccess(res, product);
  },
);
