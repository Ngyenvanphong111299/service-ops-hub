import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import type { AuthUser } from "./auth/rbac";

export type SessionData = {
  user?: AuthUser;
};

function sessionPassword(): string {
  const secret = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32) {
      throw new Error("SESSION_SECRET must be set to 32+ characters in production");
    }
    return secret;
  }
  return secret ?? "demo-change-me-in-production-32chars-min!!";
}

const sessionOptions: SessionOptions = {
  password: sessionPassword(),
  cookieName: "harborline_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  return session.user ?? null;
}