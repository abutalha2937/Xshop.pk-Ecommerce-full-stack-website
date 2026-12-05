"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";
import { ADMIN_ROLES } from "@/lib/permissions";
import { generateTotpSecret, verifyTotp, otpauthUrl } from "@/lib/totp";

type ActionResult = { ok: boolean; error?: string };
const ok = { ok: true } as const;

export async function saveStaffAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("staff");
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "staff");
  const permissions = String(formData.get("permissions") ?? "").trim() || null;
  const isActive = formData.get("isActive") !== "false";

  if (!name || !email) return { ok: false, error: "Name and email required" };
  if (!ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number])) return { ok: false, error: "Invalid role" };

  if (id) {
    const existing = await prisma.adminUser.findUnique({ where: { id } });
    if (!existing) return { ok: false, error: "Staff not found" };
    // Prevent deactivating/demoting yourself
    if (existing.id === admin.id && (!isActive || role !== "admin")) {
      return { ok: false, error: "You can't deactivate or demote your own account" };
    }
    const data: { name: string; email: string; role: string; permissions: string | null; isActive: boolean; passwordHash?: string; sessionVersion?: { increment: number } } = { name, email, role, permissions, isActive };
    if (password) {
      if (password.length < 8) return { ok: false, error: "Password must be 8+ characters" };
      data.passwordHash = await bcrypt.hash(password, 12);
      // Password rotation kills every existing session for this account
      data.sessionVersion = { increment: 1 };
    }
    if (!isActive) data.sessionVersion = { increment: 1 };
    await prisma.adminUser.update({ where: { id }, data });
    await logAdminAction(admin.id, "staff.update", "adminUser", id, { role });
  } else {
    if (!password || password.length < 8) return { ok: false, error: "Password must be 8+ characters" };
    const exists = await prisma.adminUser.findUnique({ where: { email } });
    if (exists) return { ok: false, error: "Email already in use" };
    const created = await prisma.adminUser.create({
      data: { name, email, role, permissions, isActive, passwordHash: await bcrypt.hash(password, 12) },
    });
    await logAdminAction(admin.id, "staff.create", "adminUser", created.id, { role });
  }
  revalidatePath("/admin/staff");
  return ok;
}

export async function deactivateStaffAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("staff");
  if (id === admin.id) return { ok: false, error: "You can't deactivate your own account" };
  await prisma.adminUser.update({ where: { id }, data: { isActive: false } });
  await logAdminAction(admin.id, "staff.deactivate", "adminUser", id);
  revalidatePath("/admin/staff");
  return ok;
}

// ── TOTP two-factor ──────────────────────────────────────────────
// Begin returns a fresh secret + otpauth URL for the UI to display;
// nothing is saved until the admin proves they can generate codes.

export async function totpBeginSetupAction(targetId: string): Promise<{ ok: boolean; error?: string; secret?: string; otpauth?: string }> {
  await requireAdmin("staff");
  const target = await prisma.adminUser.findUnique({ where: { id: targetId } });
  if (!target) return { ok: false, error: "Staff not found" };
  const secret = generateTotpSecret();
  return { ok: true, secret, otpauth: otpauthUrl(secret, target.email) };
}

export async function totpConfirmSetupAction(targetId: string, secret: string, code: string): Promise<ActionResult> {
  const admin = await requireAdmin("staff");
  if (!/^[A-Z2-7]{32}$/.test(secret)) return { ok: false, error: "Invalid secret" };
  if (!verifyTotp(secret, code)) return { ok: false, error: "Code doesn't match — check the time on your authenticator and retry" };
  await prisma.adminUser.update({ where: { id: targetId }, data: { totpSecret: secret } });
  await logAdminAction(admin.id, "staff.totp.enable", "adminUser", targetId);
  revalidatePath("/admin/staff");
  return ok;
}

export async function totpDisableAction(targetId: string): Promise<ActionResult> {
  const admin = await requireAdmin("staff");
  await prisma.adminUser.update({ where: { id: targetId }, data: { totpSecret: null } });
  await logAdminAction(admin.id, "staff.totp.disable", "adminUser", targetId);
  revalidatePath("/admin/staff");
  return ok;
}
