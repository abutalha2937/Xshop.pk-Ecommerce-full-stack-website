import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

// Lazy: throwing at module load breaks `next build` page-data collection on
// hosts that inject env vars at runtime only. We still refuse to sign/verify
// in production without a real secret — just at call time, not import time.
let secret: Uint8Array | null = null;
function getSecret(): Uint8Array {
  if (!secret) {
    const authSecret = process.env.AUTH_SECRET;
    if (process.env.NODE_ENV === "production" && (!authSecret || authSecret === "xshop-dev-secret-change-me")) {
      throw new Error("AUTH_SECRET must be set to a long random string in production");
    }
    secret = new TextEncoder().encode(authSecret || "xshop-dev-secret-change-me");
  }
  return secret;
}

export const ADMIN_COOKIE = "xshop_admin";
export const CUSTOMER_COOKIE = "xshop_customer";
export const CART_COOKIE = "xshop_cart";
export const WISHLIST_COOKIE = "xshop_wishlist";

export type SessionPayload = { sub: string; role?: string; ver?: number; exp?: number };

export async function createSessionToken(payload: SessionPayload, expiresIn = "7d"): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload?.sub) return null;
  const admin = await prisma.adminUser.findUnique({ where: { id: payload.sub } });
  if (!admin?.isActive) return null;
  if ((payload.ver ?? 0) !== admin.sessionVersion) return null;
  return admin;
}

export async function getCustomerSession() {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload?.sub) return null;
  const customer = await prisma.customer.findUnique({ where: { id: payload.sub } });
  if (!customer?.isActive) return null;
  // Session-version check — bumping customer.sessionVersion revokes all tokens
  if ((payload.ver ?? 0) !== customer.sessionVersion) return null;
  return customer;
}

const SESSION_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  secure: process.env.NODE_ENV === "production",
};

export function authCookieOptions(maxAgeSeconds: number) {
  return { ...SESSION_COOKIE_OPTS, maxAge: maxAgeSeconds };
}

function sessionCookieName(kind: "cart" | "wishlist") {
  return kind === "cart" ? CART_COOKIE : WISHLIST_COOKIE;
}

// Read-only: safe in Server Components. Returns null when no guest token exists yet.
export async function getSessionToken(kind: "cart" | "wishlist"): Promise<string | null> {
  const store = await cookies();
  return store.get(sessionCookieName(kind))?.value ?? null;
}

// Creates + persists the guest token. ONLY call from Server Actions / Route Handlers.
export async function ensureSessionToken(kind: "cart" | "wishlist"): Promise<string> {
  const existing = await getSessionToken(kind);
  if (existing) return existing;
  const store = await cookies();
  const token = crypto.randomUUID();
  store.set(sessionCookieName(kind), token, SESSION_COOKIE_OPTS);
  return token;
}
