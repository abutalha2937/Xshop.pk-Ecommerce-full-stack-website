"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getCartWithProducts } from "@/lib/cart";
import { checkoutSchema } from "@/lib/validation";
import { getSetting } from "@/lib/settings";
import { getCustomerSession, createSessionToken, CUSTOMER_COOKIE, authCookieOptions } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

function orderNumber() {
  return "XSP-" + Math.floor(10000 + Math.random() * 90000);
}

export async function placeOrderAction(formData: FormData) {
  if (!(await rateLimit("place-order", 5, 10 * 60_000))) {
    return { ok: false, error: "Too many attempts. Try again in a few minutes." };
  }
  const raw = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    city: String(formData.get("city") ?? ""),
    area: String(formData.get("area") ?? ""),
    address: String(formData.get("address") ?? ""),
    landmark: String(formData.get("landmark") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    paymentMethod: String(formData.get("paymentMethod") ?? "cod"),
    couponCode: String(formData.get("couponCode") ?? ""),
    createAccount: formData.get("createAccount") === "on",
    password: String(formData.get("password") ?? ""),
  };

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid checkout data" };
  }
  const data = parsed.data;

  if (data.paymentMethod !== "cod") {
    return { ok: false, error: "Only Cash on Delivery is available right now" };
  }
  const codEnabled = await getSetting("codEnabled", "true");
  if (codEnabled !== "true") return { ok: false, error: "COD is currently disabled" };

  const { cart, items } = await getCartWithProducts();
  if (!cart || items.length === 0) return { ok: false, error: "Your cart is empty" };

  // ---- Authoritative pricing ----
  let subtotal = 0;
  const lines: { productId: string; variantId: string | null; qty: number; price: number; title: string; variantName: string | null; sku: string | null; image: string | null }[] = [];

  for (const item of items) {
    const p = item.product;
    if (p.status !== "published") return { ok: false, error: `"${p.title}" is no longer available` };
    const variant = item.variant;
    const available = variant ? variant.stock : p.stock;
    if (available < item.qty) {
      return { ok: false, error: `"${p.title}" — only ${available} left in stock` };
    }
    const unitPrice = variant?.price ?? p.price;
    subtotal += unitPrice * item.qty;
    lines.push({
      productId: p.id,
      variantId: variant?.id ?? null,
      qty: item.qty,
      price: unitPrice,
      title: p.title,
      variantName: variant?.name ?? null,
      sku: variant?.sku ?? p.sku,
      image: p.images[0]?.url ?? null,
    });
  }

  // ---- Coupon ----
  let discount = 0;
  let couponId: string | null = null;
  if (data.couponCode) {
    const coupon = await prisma.coupon.findUnique({ where: { code: data.couponCode.toUpperCase() } });
    const now = new Date();
    const valid =
      coupon && coupon.isActive &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.endsAt || coupon.endsAt >= now) &&
      (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) &&
      subtotal >= coupon.minOrder;
    if (!valid) return { ok: false, error: "Invalid or expired coupon code" };
    discount = coupon.type === "percent"
      ? Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount ?? Infinity)
      : Math.min(coupon.value, subtotal);
    couponId = coupon.id;
  }

  // ---- Shipping ----
  const threshold = Number(await getSetting("freeShippingThreshold", "3000"));
  const city = await prisma.city.findFirst({ where: { name: { equals: data.city } } });
  const afterDiscount = subtotal - discount;
  const shipping = afterDiscount >= threshold ? 0 : city?.fee ?? Number(await getSetting("defaultShippingFee", "250"));
  const total = afterDiscount + shipping;

  // ---- Customer / guest ----
  const sessionCustomer = await getCustomerSession();
  let customerId = sessionCustomer?.id ?? null;
  const guestName = data.name;
  const guestPhone = data.phone;
  const guestEmail = data.email || null;

  if (data.createAccount) {
    if (!data.password) return { ok: false, error: "Password required to create account" };
    const normalizedPhone = data.phone.replace(/\D/g, "");
    const local = normalizedPhone.startsWith("92") ? "0" + normalizedPhone.slice(2) : normalizedPhone;
    const existing = await prisma.customer.findFirst({ where: { OR: [{ phone: local }, data.email ? { email: data.email } : {}] } });
    if (existing) {
      customerId = existing.id;
    } else {
      const created = await prisma.customer.create({
        data: {
          name: data.name,
          phone: local,
          email: data.email || null,
          passwordHash: await bcrypt.hash(data.password, 10),
        },
      });
      customerId = created.id;
      const token = await createSessionToken({ sub: created.id }, "30d");
      (await cookies()).set(CUSTOMER_COOKIE, token, authCookieOptions(60 * 60 * 24 * 30));
    }
  }

  // ---- Create order transactionally ----
  let num = orderNumber();
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await prisma.order.findUnique({ where: { orderNumber: num } });
    if (!exists) break;
    num = orderNumber();
  }

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber: num,
        customerId,
        guestName: customerId ? null : guestName,
        guestPhone: customerId ? null : guestPhone,
        guestEmail: customerId ? null : guestEmail,
        email: data.email || null,
        subtotal,
        discount,
        shipping,
        total,
        couponCode: data.couponCode || null,
        paymentMethod: "cod",
        paymentStatus: "pending",
        status: "pending",
        city: data.city,
        area: data.area || null,
        address: data.address,
        landmark: data.landmark || null,
        notes: data.notes || null,
        courier: city?.courier ?? null,
        codAmount: total,
        items: {
          create: lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            title: l.title,
            variantName: l.variantName,
            sku: l.sku,
            price: l.price,
            qty: l.qty,
            image: l.image,
          })),
        },
        statusHistory: {
          create: { status: "pending", note: "Order placed" },
        },
      },
    });

    // decrement stock
    for (const item of items) {
      if (item.variant) {
        await tx.productVariant.update({ where: { id: item.variant.id }, data: { stock: { decrement: item.qty } } });
      } else {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { decrement: item.qty } } });
      }
      await tx.inventoryLog.create({
        data: { productId: item.productId, variantId: item.variantId, change: -item.qty, reason: "Order", refType: "order", refId: created.id },
      });
    }
    if (couponId) {
      await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });
    }
    if (customerId) {
      const existing = await tx.address.findFirst({
        where: { customerId, address: data.address, city: data.city },
      });
      if (!existing) {
        const count = await tx.address.count({ where: { customerId } });
        await tx.address.create({
          data: {
            customerId,
            label: "Home",
            name: data.name,
            phone: data.phone,
            city: data.city,
            area: data.area || null,
            address: data.address,
            landmark: data.landmark || null,
            isDefault: count === 0,
          },
        });
      }
    }
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return created;
  });

  redirect(`/order-success?order=${encodeURIComponent(order.orderNumber)}`);
}
