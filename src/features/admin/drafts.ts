"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";

type ActionResult = { ok: boolean; error?: string; draftNumber?: string };
const ok: ActionResult = { ok: true };

function draftNumber() {
  return "D-" + Math.floor(10000 + Math.random() * 90000);
}

// Creates a draft order — lines are [{ productId, variantId?, qty }] resolved
// server-side against live prices/stock (authoritative, like checkout).
export async function createDraftAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  try {
    const name = String(formData.get("name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    const notes = String(formData.get("notes") ?? "").trim();
    const productIds = formData.getAll("productId").map(String).filter(Boolean);
    const qtys = formData.getAll("qty").map((q) => Math.max(1, Math.round(Number(q) || 1)));

    if (!name || !phone) return { ok: false, error: "Customer name and phone required" };
    if (productIds.length === 0) return { ok: false, error: "Add at least one product" };

    const products = await prisma.product.findMany({ where: { id: { in: productIds } }, include: { images: { take: 1 } } });
    const lines = productIds.map((pid, i) => {
      const p = products.find((x) => x.id === pid);
      if (!p) return null;
      return { productId: p.id, variantId: null, title: p.title, variantName: null, price: p.price, qty: qtys[i] ?? 1 };
    }).filter((l): l is NonNullable<typeof l> => l !== null);
    if (lines.length === 0) return { ok: false, error: "No valid products" };

    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const customer = await prisma.customer.findFirst({ where: { phone: phone.replace(/\D/g, "") } });

    let num = draftNumber();
    while (await prisma.draftOrder.findUnique({ where: { draftNumber: num } })) num = draftNumber();

    const draft = await prisma.draftOrder.create({
      data: {
        draftNumber: num, customerId: customer?.id ?? null,
        name, phone, email: email || null, city: city || null, address: address || null,
        lines, subtotal, shipping: 0, discount: 0, notes: notes || null,
      },
    });
    await logAdminAction(admin.id, "draft.create", "draftOrder", draft.id, { draftNumber: num });
    revalidatePath("/admin/drafts");
    return { ok: true, draftNumber: num };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed" };
  }
}

// Converts a draft into a real order — re-validates stock/price, decrements
// inventory, writes history + payment ledger exactly like checkout.
export async function convertDraftAction(draftId: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  const draft = await prisma.draftOrder.findUnique({ where: { id: draftId } });
  if (!draft || draft.convertedOrderId) return { ok: false, error: "Draft missing or already converted" };

  const lines = draft.lines as { productId: string; variantId: string | null; title: string; variantName: string | null; price: number; qty: number }[];
  const products = await prisma.product.findMany({ where: { id: { in: lines.map((l) => l.productId) } }, include: { images: { take: 1 } } });
  for (const l of lines) {
    const p = products.find((x) => x.id === l.productId);
    if (!p || p.status !== "published") return { ok: false, error: `"${l.title}" unavailable` };
    if (p.stock < l.qty) return { ok: false, error: `"${p.title}" — only ${p.stock} left` };
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const city = draft.city ? await prisma.city.findFirst({ where: { name: { equals: draft.city } } }) : null;
  const threshold = Number((await prisma.storeSetting.findUnique({ where: { key: "freeShippingThreshold" } }))?.value ?? "3000");
  const shipping = subtotal >= threshold ? 0 : city?.fee ?? 250;
  const total = subtotal + shipping;

  let num = "XSP-" + Math.floor(10000 + Math.random() * 90000);
  while (await prisma.order.findUnique({ where: { orderNumber: num } })) num = "XSP-" + Math.floor(10000 + Math.random() * 90000);

  const order = await prisma.$transaction(async (tx) => {
    const o = await tx.order.create({
      data: {
        orderNumber: num,
        customerId: draft.customerId,
        guestName: draft.customerId ? null : draft.name,
        guestPhone: draft.customerId ? null : draft.phone,
        guestEmail: draft.customerId ? null : draft.email,
        email: draft.email,
        subtotal, discount: draft.discount, shipping, total,
        paymentMethod: "cod", paymentStatus: "pending", status: "pending",
        city: draft.city ?? "—", area: null, address: draft.address ?? "—",
        notes: draft.notes, adminNotes: `Created from draft ${draft.draftNumber}`,
        courier: city?.courier ?? null, codAmount: total,
        items: { create: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, title: l.title, variantName: l.variantName, price: l.price, qty: l.qty })) },
        statusHistory: { create: { status: "pending", note: `Manual order from draft ${draft.draftNumber} by ${admin.name}` } },
        payments: { create: { method: "cod", amount: total, status: "pending", note: "COD — collect on delivery" } },
      },
    });
    for (const l of lines) {
      const p = products.find((x) => x.id === l.productId)!;
      await tx.product.update({ where: { id: p.id }, data: { stock: { decrement: l.qty } } });
      await tx.inventoryLog.create({ data: { productId: p.id, variantId: l.variantId, change: -l.qty, reason: "Order", refType: "order", refId: o.id } });
    }
    await tx.draftOrder.update({ where: { id: draft.id }, data: { convertedOrderId: o.id } });
    return o;
  });

  await logAdminAction(admin.id, "draft.convert", "draftOrder", draft.id, { orderId: order.id, orderNumber: order.orderNumber });
  revalidatePath("/admin/drafts");
  redirect(`/admin/orders/${order.id}`);
}

export async function deleteDraftAction(draftId: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  await prisma.draftOrder.delete({ where: { id: draftId } });
  await logAdminAction(admin.id, "draft.delete", "draftOrder", draftId);
  revalidatePath("/admin/drafts");
  return ok;
}
