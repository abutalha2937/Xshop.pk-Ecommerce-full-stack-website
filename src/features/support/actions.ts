"use server";

import { prisma } from "@/lib/db";
import { corporateSchema, rmaSchema, contactSchema, newsletterSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { fireTrigger } from "@/lib/automation";

const RATE_LIMITED = { ok: false, error: "Too many attempts. Try again in a few minutes." } as const;

export async function submitCorporateQuoteAction(_prev: unknown, formData: FormData) {
  if (!(await rateLimit("corporate", 3, 10 * 60_000))) return RATE_LIMITED;
  const parsed = corporateSchema.safeParse({
    company: String(formData.get("company") ?? ""),
    contact: String(formData.get("contact") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    qty: Number(formData.get("qty") ?? 0),
    interest: String(formData.get("interest") ?? ""),
    message: String(formData.get("message") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  await prisma.corporateQuote.create({ data: parsed.data });
  return { ok: true };
}

export async function submitRmaAction(_prev: unknown, formData: FormData) {
  if (!(await rateLimit("rma", 3, 10 * 60_000))) return RATE_LIMITED;
  const parsed = rmaSchema.safeParse({
    orderNumber: String(formData.get("orderNumber") ?? ""),
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    product: String(formData.get("product") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  const rmaNumber = "RMA-" + Math.floor(1000 + Math.random() * 9000);
  // Link to the real order so admin restock/refund actions can resolve against it
  let orderId: string | null = null;
  let productId: string | null = null;
  if (parsed.data.orderNumber) {
    const order = await prisma.order.findUnique({
      where: { orderNumber: parsed.data.orderNumber },
      include: { items: true, customer: { select: { phone: true } } },
    });
    if (order) {
      // Ownership check — don't let anyone file returns against an order that
      // isn't theirs. Phone must match the order's contact number.
      const submitted = parsed.data.phone.replace(/\D/g, "");
      const orderPhones = [order.guestPhone, order.customer?.phone]
        .filter(Boolean)
        .map((p) => (p as string).replace(/\D/g, ""));
      const owned = orderPhones.some((p) => p.endsWith(submitted.slice(-10)) || submitted.endsWith(p.slice(-10)));
      if (!owned) {
        return { ok: false, error: "The phone number doesn't match this order's contact number." };
      }
      orderId = order.id;
      if (parsed.data.product) {
        const match = order.items.find((i) => i.title.toLowerCase().includes(parsed.data.product!.toLowerCase()));
        productId = match?.productId ?? null;
      }
    }
  }
  const rma = await prisma.rmaRequest.create({
    data: { ...parsed.data, rmaNumber, orderNumber: parsed.data.orderNumber || null, orderId, productId },
  });
  fireTrigger("return_created", "rma", rma.id, `return_created`, `Return ${rma.rmaNumber} created${parsed.data.orderNumber ? ` for ${parsed.data.orderNumber}` : ""}`).catch(() => {});
  return { ok: true, rmaNumber };
}

export async function submitContactAction(_prev: unknown, formData: FormData) {
  if (!(await rateLimit("contact", 5, 10 * 60_000))) return RATE_LIMITED;
  const parsed = contactSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  await prisma.contactMessage.create({ data: parsed.data });
  return { ok: true };
}

export async function newsletterAction(_prev: unknown, formData: FormData) {
  if (!(await rateLimit("newsletter", 5, 10 * 60_000))) return RATE_LIMITED;
  const parsed = newsletterSchema.safeParse({ email: String(formData.get("email") ?? "") });
  if (!parsed.success) return { ok: false, error: "Enter a valid email" };
  await prisma.newsletterSubscriber.upsert({
    where: { email: parsed.data.email.toLowerCase() },
    update: {},
    create: { email: parsed.data.email.toLowerCase() },
  });
  return { ok: true };
}
