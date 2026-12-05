"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { authLoginSchema } from "@/lib/validation";
import { createSessionToken, ADMIN_COOKIE, getAdminSession, authCookieOptions } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { verifyTotp } from "@/lib/totp";

export async function adminLoginAction(_prev: unknown, formData: FormData) {
  if (!(await rateLimit("admin-login", 8, 5 * 60_000))) {
    return { ok: false, error: "Too many attempts. Try again in a few minutes." };
  }
  const parsed = authLoginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "Enter email and password" };

  const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email } });
  if (!admin?.isActive || !(await bcrypt.compare(parsed.data.password, admin.passwordHash))) {
    return { ok: false, error: "Invalid credentials" };
  }
  if (admin.totpSecret) {
    const code = String(formData.get("code") ?? "");
    if (!code) return { ok: false, needsCode: true } as const;
    if (!(await rateLimit("admin-totp", 5, 5 * 60_000))) {
      return { ok: false, needsCode: true, error: "Too many attempts. Try again in a few minutes." };
    }
    if (!verifyTotp(admin.totpSecret, code)) {
      return { ok: false, needsCode: true, error: "Enter a valid 6-digit authenticator code" };
    }
  }
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await prisma.auditLog.create({ data: { adminId: admin.id, action: "admin.login" } });
  const token = await createSessionToken({ sub: admin.id, role: admin.role, ver: admin.sessionVersion }, "12h");
  (await cookies()).set(ADMIN_COOKIE, token, authCookieOptions(60 * 60 * 12));
  redirect("/admin");
}

export async function adminLogoutAction() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

export async function requireAdmin(permission?: string) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (permission) {
    const { can } = await import("@/lib/permissions");
    const extra = admin.permissions ? admin.permissions.split(",").map((p) => p.trim()).filter(Boolean) : null;
    if (!can(admin.role, permission, extra)) {
      throw new Error(`Forbidden: requires "${permission}" permission`);
    }
  }
  return admin;
}

export async function logAdminAction(adminId: string | undefined, action: string, entity?: string, entityId?: string, meta?: object) {
  await prisma.auditLog.create({
    data: { adminId: adminId ?? null, action, entity, entityId, meta: meta as object },
  });
}
