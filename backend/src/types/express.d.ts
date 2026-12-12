import type { UserRole } from "../common/constants/enums.ts";

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  companyId?: string;
  artisanProfileId?: string;
}

declare global {
  namespace Express {
    interface Request {
      id: string;
      user?: AuthenticatedUser;
      rawBody?: Buffer;
      validatedParams?: Record<string, unknown>;
      validatedQuery?: Record<string, unknown>;
    }
  }
}

export {};
