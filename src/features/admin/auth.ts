"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { authLoginSchema } from "@/lib/validation";
import { createSessionToken, ADMIN_COOKIE, getAdminSession, authCookieOptions } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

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
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  const token = await createSessionToken({ sub: admin.id, role: admin.role }, "12h");
  (await cookies()).set(ADMIN_COOKIE, token, authCookieOptions(60 * 60 * 12));
  redirect("/admin");
}

export async function adminLogoutAction() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

export async function requireAdmin() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function logAdminAction(adminId: string | undefined, action: string, entity?: string, entityId?: string, meta?: object) {
  await prisma.auditLog.create({
    data: { adminId: adminId ?? null, action, entity, entityId, meta: meta as object },
  });
}
