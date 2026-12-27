import type { Avatar } from "./avatar";

export interface Env {
  DB: D1Database;
  LOBBY: DurableObjectNamespace;
  RATE_LIMITER: DurableObjectNamespace;
  CORS_ORIGINS: string;
  /** Set only by `npm run dev`. */
  LOCAL_DEV?: string;
}

export interface SessionUser {
  id: string;
  username: string;
  isAdmin: boolean;
  isHoster: boolean;
  isDisplay: boolean;
  avatar: Avatar | null;
}
