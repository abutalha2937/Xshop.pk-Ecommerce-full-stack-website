"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { authLoginSchema } from "@/lib/validation";
import { createSessionToken, CUSTOMER_COOKIE, getCustomerSession, authCookieOptions } from "@/lib/auth";
import { formatPkPhone, isValidPkPhone } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";

async function setCustomerCookie(customerId: string) {
  const c = await prisma.customer.findUnique({ where: { id: customerId }, select: { sessionVersion: true } });
  const token = await createSessionToken({ sub: customerId, ver: c?.sessionVersion ?? 1 }, "30d");
  (await cookies()).set(CUSTOMER_COOKIE, token, authCookieOptions(60 * 60 * 24 * 30));
}

export async function loginAction(_prev: unknown, formData: FormData) {
  if (!(await rateLimit("login", 10, 5 * 60_000))) {
    return { ok: false, error: "Too many attempts. Try again later." };
  }
  const parsed = authLoginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "Enter a valid email and password" };

  // Login by email OR phone number
  const ident = parsed.data.email;
  const phone = formatPkPhone(ident);
  const customer = await prisma.customer.findFirst({
    where: isValidPkPhone(phone) ? { phone } : { email: ident.toLowerCase() },
  });
  if (!customer?.passwordHash || !(await bcrypt.compare(parsed.data.password, customer.passwordHash))) {
    return { ok: false, error: "Invalid email or password" };
  }
  if (!customer.isActive || customer.blocked) return { ok: false, error: "Account disabled" };
  await prisma.customer.update({ where: { id: customer.id }, data: { lastLoginAt: new Date() } });
  await setCustomerCookie(customer.id);
  redirect("/account");
}

export async function registerAction(_prev: unknown, formData: FormData) {
  if (!(await rateLimit("register", 8, 10 * 60_000))) {
    return { ok: false, error: "Too many attempts. Try again later." };
  }
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = formatPkPhone(String(formData.get("phone") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (name.length < 2) return { ok: false, error: "Enter your full name" };
  if (!isValidPkPhone(phone)) return { ok: false, error: "Enter a valid Pakistani mobile number (03XX-XXXXXXX)" };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters" };

  const existing = await prisma.customer.findFirst({ where: { OR: [{ phone }, email ? { email: email.toLowerCase() } : {}] } });
  if (existing) {
    // Guest-checkout customer upgrading to a full account — orders are already
    // linked to this record, so claiming it is the correct path. BUT the claim
    // requires proof: the email already on file must match what the registrant
    // provides. Phone alone is not proof — anyone could type a victim's number.
    if (!existing.passwordHash && existing.phone === phone) {
      if (!existing.email) {
        return { ok: false, error: "This phone number has previous orders. To protect that account, contact support to verify ownership and claim it." };
      }
      if (existing.email !== email.toLowerCase()) {
        return { ok: false, error: "An account with this phone already exists — enter the email used at checkout, or contact support" };
      }
      const upgraded = await prisma.customer.update({
        where: { id: existing.id },
        data: { name, passwordHash: await bcrypt.hash(password, 10) },
      });
      await setCustomerCookie(upgraded.id);
      redirect("/account");
    }
    return { ok: false, error: "An account with this phone or email already exists — sign in instead" };
  }

  const customer = await prisma.customer.create({
    data: { name, phone, email: email.toLowerCase() || null, passwordHash: await bcrypt.hash(password, 10) },
  });
  await setCustomerCookie(customer.id);
  redirect("/account");
}

export async function logoutAction() {
  (await cookies()).delete(CUSTOMER_COOKIE);
  redirect("/");
}

export async function updateProfileAction(_prev: unknown, formData: FormData) {
  const customer = await getCustomerSession();
  if (!customer) return { ok: false, error: "Not logged in" };
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (name.length < 2) return { ok: false, error: "Name required" };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email" };
  if (email) {
    const taken = await prisma.customer.findFirst({ where: { email, NOT: { id: customer.id } } });
    if (taken) return { ok: false, error: "That email is already used by another account" };
  }
  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      name,
      email: email || null,
      // Email changed → needs re-verification before it's trusted again
      ...(email !== (customer.email ?? "") ? { emailVerifiedAt: null } : {}),
    },
  });
  return { ok: true };
}
