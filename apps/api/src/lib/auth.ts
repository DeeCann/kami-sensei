import bcrypt from "bcryptjs";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { env } from "../env.js";
import { prisma } from "./prisma.js";

export const SESSION_COOKIE_NAME = "kami_session";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface SessionPayload {
  sub: string;
  role: UserRole;
}

export function signSessionToken(user: { id: string; role: UserRole }): string {
  return jwt.sign({ sub: user.id, role: user.role } satisfies SessionPayload, env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
  });
}

export async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token || typeof token !== "string") return null;

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as SessionPayload;
    if (!decoded?.sub) return null;

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, name: true, role: true, active: true },
    });

    if (!user || !user.active) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await resolveAuthUser(req);
  if (!user) {
    res.status(401).json({ error: "Wymagane zalogowanie" });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user ?? (await resolveAuthUser(req));
    if (!user) {
      res.status(401).json({ error: "Wymagane zalogowanie" });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: "Brak uprawnień do tej operacji" });
      return;
    }
    req.user = user;
    next();
  };
}

export async function ensureInitialAdmin(): Promise<void> {
  const adminCount = await prisma.user.count({ where: { role: UserRole.ADMIN } });
  if (adminCount > 0) return;

  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);

  await prisma.user.upsert({
    where: { email },
    update: { role: UserRole.ADMIN, active: true },
    create: {
      email,
      name: "Administrator Kami Sensei",
      passwordHash,
      role: UserRole.ADMIN,
      active: true,
    },
  });
  console.log(`Ensured initial admin account: ${email}`);
}
