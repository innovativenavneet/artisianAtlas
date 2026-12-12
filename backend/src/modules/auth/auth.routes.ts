import type { Request, Response } from "express";
import { Router } from "express";
import { authenticate } from "../../common/middleware/auth.ts";
import { authRateLimiter } from "../../common/middleware/rate-limit.ts";
import { validate } from "../../common/middleware/validate.ts";
import { sendSuccess } from "../../common/utils/response.ts";
import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from "./auth.schemas.ts";
import {
  getCurrentUserProfile,
  loginUser,
  registerUser,
  revokeRefreshTokens,
  rotateRefreshToken,
} from "./auth.service.ts";

export const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  validate({ body: registerSchema }),
  async (req: Request, res: Response) => {
    const result = await registerUser(req.body, String(req.id));
    sendSuccess(res, result, {}, 201);
  },
);

authRouter.post(
  "/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  async (req: Request, res: Response) => {
    const result = await loginUser(req.body, String(req.id));
    sendSuccess(res, result);
  },
);

authRouter.post(
  "/refresh",
  authRateLimiter,
  validate({ body: refreshSchema }),
  async (req: Request, res: Response) => {
    const result = await rotateRefreshToken(req.body.refreshToken);
    sendSuccess(res, result);
  },
);

authRouter.post(
  "/logout",
  authenticate,
  validate({ body: logoutSchema }),
  async (req: Request, res: Response) => {
    await revokeRefreshTokens(req.user!.userId, req.body?.refreshToken);
    sendSuccess(res, { loggedOut: true });
  },
);

authRouter.get("/me", authenticate, async (req: Request, res: Response) => {
  const profile = await getCurrentUserProfile(req.user!.userId);
  sendSuccess(res, profile);
});
