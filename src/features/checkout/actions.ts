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
import { notifyOrderPlaced } from "@/lib/notify";
import { markSessionOrdered } from "@/lib/visitors";
import { fireTrigger } from "@/lib/automation";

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
    giftCardCode: String(formData.get("giftCardCode") ?? ""),
    createAccount: formData.get("createAccount") === "on",
    useCredit: formData.get("useCredit") === "1" || formData.get("useCredit") === "on",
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

  // ---- Coupon (percent | fixed | free_shipping) ----
  let discount = 0;
  let couponId: string | null = null;
  let couponType: string | null = null;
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
    couponType = coupon!.type;
    discount = couponType === "percent"
      ? Math.min(Math.round((subtotal * coupon!.value) / 100), coupon!.maxDiscount ?? Infinity)
      : couponType === "fixed" ? Math.min(coupon!.value, subtotal) : 0;
    couponId = coupon!.id;
  }

  // ---- Blocklist check — phone-based fraud block ----
  const phoneNorm = data.phone.replace(/\D/g, "");
  const phoneLocal = phoneNorm.startsWith("92") ? "0" + phoneNorm.slice(2) : phoneNorm;
  const blocked = await prisma.customer.findFirst({ where: { blocked: true, OR: [{ phone: phoneLocal }, { phone: data.phone }] } });
  if (blocked) return { ok: false, error: "Unable to place this order. Please contact support." };

  // ---- Shipping ----
  const threshold = Number(await getSetting("freeShippingThreshold", "3000"));
  const city = await prisma.city.findFirst({ where: { name: { equals: data.city } } });
  let afterDiscount = subtotal - discount;
  // free_shipping coupon type zeroes the shipping fee
  const shipping = afterDiscount >= threshold || couponType === "free_shipping" ? 0 : city?.fee ?? Number(await getSetting("defaultShippingFee", "250"));
  afterDiscount += shipping;

  // ---- Gift card redemption ----
  let giftCardId: string | null = null;
  let giftCardApplied = 0;
  if (raw.giftCardCode.trim()) {
    const card = await prisma.giftCard.findUnique({ where: { code: raw.giftCardCode.trim().toUpperCase() } });
    if (!card || card.disabledAt || (card.expiresAt && card.expiresAt < new Date()) || card.balance <= 0) {
      return { ok: false, error: "Invalid or expired gift card" };
    }
    giftCardId = card.id;
    giftCardApplied = Math.min(card.balance, afterDiscount);
  }
  const total = Math.max(0, afterDiscount - giftCardApplied);

  // ---- Customer / guest ----
  const sessionCustomer = await getCustomerSession();
  let customerId = sessionCustomer?.id ?? null;

  // ---- Store credit (wallet) — verified inside the transaction below ----
  const wantCredit = raw.useCredit && String(await getSetting("walletEnabled", "true")) === "true";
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

  // Marketing attribution captured on landing (xshop_attr cookie)
  let attr: Record<string, string> = {};
  try {
    const raw = (await cookies()).get("xshop_attr")?.value;
    if (raw) attr = JSON.parse(decodeURIComponent(raw));
  } catch {}

  let order: { id: string; orderNumber: string; total: number };
  let newLevels: { productId: string; stock: number }[] = [];
  try {
    ({ created: order, newLevels } = await prisma.$transaction(async (tx) => {
    // Store credit: atomically verify balance + cap at amount due inside the transaction.
    let creditApplied = 0;
    if (wantCredit && customerId) {
      const fresh = await tx.customer.findUnique({ where: { id: customerId }, select: { storeCredit: true } });
      creditApplied = Math.min(Math.max(fresh?.storeCredit ?? 0, 0), total);
    }
    const payable = total - creditApplied;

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
        total: payable,
        creditUsed: creditApplied,
        couponCode: data.couponCode || null,
        giftCardCode: giftCardId ? raw.giftCardCode.trim().toUpperCase() : null,
        giftCardAmount: giftCardApplied > 0 ? giftCardApplied : null,
        paymentMethod: "cod",
        paymentStatus: "pending",
        status: "pending",
        city: data.city,
        area: data.area || null,
        address: data.address,
        landmark: data.landmark || null,
        notes: data.notes || null,
        courier: city?.courier ?? null,
        codAmount: payable,
        utmSource: attr.first_utm_source ?? attr.utm_source ?? null,
        utmMedium: attr.first_utm_medium ?? attr.utm_medium ?? null,
        utmCampaign: attr.first_utm_campaign ?? attr.utm_campaign ?? null,
        utmContent: attr.utm_content ?? null,
        utmTerm: attr.utm_term ?? null,
        lastUtmSource: attr.last_utm_source ?? attr.utm_source ?? null,
        lastUtmMedium: attr.last_utm_medium ?? attr.utm_medium ?? null,
        lastUtmCampaign: attr.last_utm_campaign ?? attr.utm_campaign ?? null,
        clickIds: { fbclid: attr.fbclid, gclid: attr.gclid, ttclid: attr.ttclid },
        landingPage: attr.landingPage ?? null,
        referrer: attr.referrer ?? null,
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
        payments: {
          create: { method: "cod", amount: payable, status: "pending", note: creditApplied > 0 ? `COD — collect on delivery (${creditApplied} PKR credit applied)` : "COD — collect on delivery" },
        },
      },
    });

    if (creditApplied > 0 && customerId) {
      const res = await tx.customer.updateMany({ where: { id: customerId, storeCredit: { gte: creditApplied } }, data: { storeCredit: { decrement: creditApplied } } });
      if (res.count === 0) throw new Error("Store credit balance changed — please try again");
      const c = await tx.customer.findUniqueOrThrow({ where: { id: customerId }, select: { storeCredit: true } });
      await tx.walletTransaction.create({
        data: { customerId, amount: -creditApplied, type: "redeem", reason: `Order ${num}`, refType: "order", refId: created.id, balanceAfter: c.storeCredit },
      });
    }

    // decrement stock
    const newLevels: { productId: string; stock: number }[] = [];
    for (const item of items) {
      // Conditional decrement — two simultaneous orders can't oversell the same unit.
      if (item.variant) {
        const res = await tx.productVariant.updateMany({ where: { id: item.variant.id, stock: { gte: item.qty } }, data: { stock: { decrement: item.qty } } });
        if (res.count === 0) throw new Error(`Out of stock: ${item.variant.name ?? item.product.title}`);
        const v = await tx.productVariant.findUniqueOrThrow({ where: { id: item.variant.id }, select: { stock: true } });
        newLevels.push({ productId: item.productId, stock: v.stock });
      } else {
        const res = await tx.product.updateMany({ where: { id: item.productId, stock: { gte: item.qty } }, data: { stock: { decrement: item.qty } } });
        if (res.count === 0) throw new Error(`Out of stock: ${item.product.title}`);
        const p = await tx.product.findUniqueOrThrow({ where: { id: item.productId }, select: { stock: true } });
        newLevels.push({ productId: item.productId, stock: p.stock });
      }
      await tx.inventoryLog.create({
        data: { productId: item.productId, variantId: item.variantId, change: -item.qty, reason: "Order", refType: "order", refId: created.id },
      });
    }
    if (couponId) {
      await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });
    }
    if (giftCardId && giftCardApplied > 0) {
      // Guarded decrement — if another order drained the card first, this rolls back.
      const res = await tx.giftCard.updateMany({ where: { id: giftCardId, balance: { gte: giftCardApplied } }, data: { balance: { decrement: giftCardApplied } } });
      if (res.count === 0) throw new Error("Gift card balance changed — please try again");
      await tx.giftCardTransaction.create({
        data: { cardId: giftCardId, orderId: created.id, amount: -giftCardApplied, note: `Redeemed on ${created.orderNumber}` },
      });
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
    // If this cart had a recovery link in play, mark it recovered → this order
    if (cart.recoveryStatus && cart.recoveryStatus !== "recovered" && cart.recoveryToken) {
      await tx.cart.update({ where: { id: cart.id }, data: { recoveryStatus: "recovered", recoveredAt: new Date(), recoveredOrderId: created.id } });
    }
    return { created, newLevels };
    }));
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message ? e.message : "Could not place the order — please try again" };
  }

  // Visitor-session conversion mark + notifications — never block checkout on them
  const sid = (await cookies()).get("xshop_sid")?.value;
  markSessionOrdered(sid, order.id).catch(() => {});
  notifyOrderPlaced(order, data.name, data.phone, data.email || undefined).catch(() => {});
  // Automation triggers — order created + per-product low-stock check
  fireTrigger("order_created", "order", order.id, `order_created`, `Order ${order.orderNumber} placed (${order.total} PKR)`).catch(() => {});
  for (const lv of newLevels) {
    fireTrigger("low_stock", "product", lv.productId, `low_stock:${lv.productId}:${lv.stock}`, `Stock dropped to ${lv.stock}`, { threshold: lv.stock }).catch(() => {});
  }

  redirect(`/order-success?order=${encodeURIComponent(order.orderNumber)}`);
}
