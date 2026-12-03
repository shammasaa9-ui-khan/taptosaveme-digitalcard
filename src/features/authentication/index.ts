import type { UserRole } from "@/types";

export interface AuthSessionSummary {
  userId: string;
  email: string;
  role: UserRole;
}

export * from "./schemas";
export * from "./components";
export { resolvePostLoginRedirectAction } from "./services/actions";
