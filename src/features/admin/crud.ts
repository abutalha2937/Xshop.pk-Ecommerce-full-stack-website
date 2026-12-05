"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";
import { requireAdmin, logAdminAction } from "./auth";
import { ORDER_STATUSES, PAYMENT_STATUSES, STOCK_RESTORE_STATUSES } from "@/lib/constants";
import { notifyOrderStatus, notifyCustomer } from "@/lib/notify";
import { awardLoyaltyPoints, reverseLoyaltyPoints } from "@/lib/loyalty";
import { fireTrigger } from "@/lib/automation";

type ActionResult = { ok: boolean; error?: string };
const ok: ActionResult = { ok: true };

// ---------- Categories ----------

export async function saveCategoryAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("categories");
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { ok: false, error: "Name required" };
  const data = {
    name,
    slug: id ? undefined : slugify(name),
    description: String(formData.get("description") ?? "") || null,
    image: String(formData.get("image") ?? "") || null,
    parentId: String(formData.get("parentId") ?? "") || null,
    sortOrder: Number(formData.get("sortOrder") ?? 0),
    isActive: formData.get("isActive") === "on",
    showInNav: formData.get("showInNav") === "on",
    seoTitle: String(formData.get("seoTitle") ?? "") || null,
    seoDesc: String(formData.get("seoDesc") ?? "") || null,
  };
  if (id) {
    const exists = await prisma.category.findUnique({ where: { id } });
    if (!exists) return { ok: false, error: "Not found" };
    if (data.parentId === id) return { ok: false, error: "Category cannot be its own parent" };
    await prisma.category.update({ where: { id }, data });
    await logAdminAction(admin.id, "category.update", "category", id);
  } else {
    const created = await prisma.category.create({ data: data as never });
    await logAdminAction(admin.id, "category.create", "category", created.id);
  }
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return ok;
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("categories");
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) return { ok: false, error: `${count} products use this category` };
  await prisma.category.delete({ where: { id } });
  await logAdminAction(admin.id, "category.delete", "category", id);
  revalidatePath("/admin/categories");
  return ok;
}

// ---------- Orders ----------

export async function updateOrderStatusAction(orderId: string, status: string, note?: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  if (!ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) return { ok: false, error: "Invalid status" };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status } });
    await tx.orderStatusHistory.create({ data: { orderId, status, note: note || `Status → ${status}` } });
    if (
      STOCK_RESTORE_STATUSES.includes(status as (typeof STOCK_RESTORE_STATUSES)[number]) &&
      !STOCK_RESTORE_STATUSES.includes(order.status as (typeof STOCK_RESTORE_STATUSES)[number])
    ) {
      const items = await tx.orderItem.findMany({ where: { orderId } });
      for (const item of items) {
        if (item.variantId) {
          await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.qty } } });
        } else {
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
        }
        await tx.inventoryLog.create({ data: { productId: item.productId, variantId: item.variantId, change: item.qty, reason: `Order ${order.orderNumber} ${status}`, refType: "order", refId: orderId } });
      }
    }
  });
  await logAdminAction(admin.id, "order.status", "order", orderId, { status });
  fireTrigger("order_status", "order", orderId, `order_status:${status}`, `Order ${order.orderNumber} → ${status}`, { status }).catch(() => {});
  // Loyalty — award on delivery, reverse on refund/return (settings-gated, never blocks)
  if (order.customerId) {
    if (status === "delivered") awardLoyaltyPoints(order.customerId, order.id, order.orderNumber, order.total).catch(() => {});
    if (["cancelled", "returned", "refunded"].includes(status)) reverseLoyaltyPoints(order.customerId, order.id, order.orderNumber).catch(() => {});
  }
  const full = await prisma.order.findUnique({ where: { id: orderId }, include: { customer: true } });
  if (full) {
    notifyOrderStatus(
      { id: full.id, orderNumber: full.orderNumber },
      status,
      {
        name: full.guestName ?? full.customer?.name ?? "",
        phone: full.guestPhone ?? full.customer?.phone,
        email: full.guestEmail ?? full.email ?? full.customer?.email,
        tracking: full.trackingNumber ?? undefined,
        note,
        customerId: full.customerId,
      }
    ).catch(() => {});
  }
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return ok;
}

export async function updateOrderDetailsAction(orderId: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Not found" };
  await prisma.order.update({
    where: { id: orderId },
    data: {
      courier: String(formData.get("courier") ?? "") || null,
      trackingNumber: String(formData.get("trackingNumber") ?? "") || null,
      adminNotes: String(formData.get("adminNotes") ?? "") || null,
      tags: String(formData.get("tags") ?? "") || null,
      // Contact/delivery fields — editable pre-dispatch; item edits need cancel+reorder
      guestName: String(formData.get("guestName") ?? "") || order.guestName,
      guestPhone: String(formData.get("guestPhone") ?? "") || order.guestPhone,
      guestEmail: String(formData.get("guestEmail") ?? "") || order.guestEmail,
      city: String(formData.get("city") ?? "") || order.city,
      address: String(formData.get("address") ?? "") || order.address,
      area: String(formData.get("area") ?? "") || order.area,
    },
  });
  await logAdminAction(admin.id, "order.update", "order", orderId);
  revalidatePath(`/admin/orders/${orderId}`);
  return ok;
}

// Bulk order operations — status change or tag add. Confirmation happens client-side.
export async function bulkOrderAction(orderIds: string[], action: "status" | "tag" | "export", value?: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  if (!orderIds.length) return { ok: false, error: "No orders selected" };
  if (orderIds.length > 200) return { ok: false, error: "Max 200 orders per bulk action" };

  if (action === "status" && value) {
    for (const id of orderIds) {
      const order = await prisma.order.findUnique({ where: { id } });
      if (!order || order.status === value) continue;
      await prisma.$transaction([
        prisma.order.update({ where: { id }, data: { status: value } }),
        prisma.orderStatusHistory.create({ data: { orderId: id, status: value, note: `Bulk status change by ${admin.name}` } }),
      ]);
    }
  } else if (action === "tag" && value) {
    for (const id of orderIds) {
      const order = await prisma.order.findUnique({ where: { id } });
      if (!order) continue;
      const tags = new Set((order.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean));
      tags.add(value);
      await prisma.order.update({ where: { id }, data: { tags: [...tags].join(",") } });
    }
  }
  await logAdminAction(admin.id, `order.bulk.${action}`, "order", orderIds.join(","), { value });
  revalidatePath("/admin/orders");
  return ok;
}

export async function updatePaymentStatusAction(orderId: string, status: string, note?: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  if (!PAYMENT_STATUSES.includes(status as (typeof PAYMENT_STATUSES)[number])) return { ok: false, error: "Invalid payment status" };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };
  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: status } });
    await tx.orderStatusHistory.create({ data: { orderId, status: order.status, note: note || `Payment → ${status}` } });
  });
  await logAdminAction(admin.id, "order.payment", "order", orderId, { paymentStatus: status });
  if (status === "failed" || status === "refunded") {
    fireTrigger("payment_failed", "order", orderId, `payment_failed:${status}`, `Order ${order.orderNumber} payment → ${status}`, { status }).catch(() => {});
  }
  if (order.customerId) {
    const label = status === "paid" ? "Payment received" : status === "failed" ? "Payment failed" : status === "refunded" ? "Refund recorded" : `Payment ${status}`;
    notifyCustomer(order.customerId, "payment", `${label} — ${order.orderNumber}`, undefined, `/account/orders/${orderId}`).catch(() => {});
  }
  revalidatePath(`/admin/orders/${orderId}`);
  return ok;
}

export async function markCodCollectedAction(orderId: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };
  if (order.paymentMethod !== "cod") return { ok: false, error: "Not a COD order" };
  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { codCollectedAt: new Date(), paymentStatus: "paid" } });
    await tx.payment.updateMany({
      where: { orderId, method: "cod", status: "pending" },
      data: { status: "paid", processedAt: new Date() },
    });
    await tx.orderStatusHistory.create({ data: { orderId, status: order.status, note: `COD collected — ${order.codAmount ?? order.total} PKR` } });
  });
  await logAdminAction(admin.id, "order.cod.collected", "order", orderId);
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return ok;
}

export async function markCodSettledAction(orderId: string, settlementRef?: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };
  if (!order.codCollectedAt) return { ok: false, error: "COD not marked as collected yet" };
  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: { codSettledAt: new Date(), codSettlementRef: settlementRef || null },
    });
    await tx.orderStatusHistory.create({ data: { orderId, status: order.status, note: `COD settled by courier${settlementRef ? ` (ref ${settlementRef})` : ""}` } });
  });
  await logAdminAction(admin.id, "order.cod.settled", "order", orderId, { settlementRef });
  revalidatePath(`/admin/orders/${orderId}`);
  return ok;
}

export async function markRtoAction(orderId: string, charges?: number, reason?: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };
  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: { status: "returned", rtoAt: new Date(), rtoCharges: charges ?? null, rtoReason: reason || null },
    });
    await tx.orderStatusHistory.create({ data: { orderId, status: "returned", note: `Return to origin${reason ? ` — ${reason}` : ""}` } });
    // Restore stock if it isn't already restored
    if (!STOCK_RESTORE_STATUSES.includes(order.status as (typeof STOCK_RESTORE_STATUSES)[number])) {
      const items = await tx.orderItem.findMany({ where: { orderId } });
      for (const item of items) {
        if (item.variantId) {
          await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.qty } } });
        } else {
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
        }
        await tx.inventoryLog.create({ data: { productId: item.productId, variantId: item.variantId, change: item.qty, reason: `Order ${order.orderNumber} RTO`, refType: "order", refId: orderId } });
      }
    }
  });
  await logAdminAction(admin.id, "order.rto", "order", orderId, { charges, reason });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return ok;
}

// ---------- Coupons ----------

export async function saveCouponAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("coupons");
  const id = String(formData.get("id") ?? "");
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!code) return { ok: false, error: "Code required" };
  const data = {
    code,
    type: String(formData.get("type") ?? "percent"),
    value: Number(formData.get("value") ?? 0),
    minOrder: Number(formData.get("minOrder") ?? 0),
    maxDiscount: formData.get("maxDiscount") ? Number(formData.get("maxDiscount")) : null,
    usageLimit: formData.get("usageLimit") ? Number(formData.get("usageLimit")) : null,
    isActive: formData.get("isActive") === "on",
  };
  if (id) await prisma.coupon.update({ where: { id }, data });
  else await prisma.coupon.create({ data });
  await logAdminAction(admin.id, id ? "coupon.update" : "coupon.create", "coupon", id || code);
  revalidatePath("/admin/coupons");
  return ok;
}

export async function deleteCouponAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("coupons");
  await prisma.coupon.delete({ where: { id } });
  await logAdminAction(admin.id, "coupon.delete", "coupon", id);
  revalidatePath("/admin/coupons");
  return ok;
}

// ---------- Reviews ----------

export async function moderateReviewAction(reviewId: string, status: "approved" | "rejected"): Promise<ActionResult> {
  const admin = await requireAdmin("reviews");
  await prisma.review.update({ where: { id: reviewId }, data: { status } });
  await logAdminAction(admin.id, `review.${status}`, "review", reviewId);
  revalidatePath("/admin/reviews");
  return ok;
}

// ---------- Content ----------

export async function savePageAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const id = String(formData.get("id") ?? "");
  const data = {
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    content: String(formData.get("content") ?? ""),
    seoTitle: String(formData.get("seoTitle") ?? "") || null,
    seoDesc: String(formData.get("seoDesc") ?? "") || null,
    isPublished: formData.get("isPublished") === "on",
  };
  if (id) {
    await prisma.page.update({ where: { id }, data });
    await logAdminAction(admin.id, "page.update", "page", id);
  } else {
    await prisma.page.create({ data });
    await logAdminAction(admin.id, "page.create", "page", data.slug);
  }
  revalidatePath("/admin/content");
  return ok;
}

export async function deletePageAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  await prisma.page.delete({ where: { id } });
  await logAdminAction(admin.id, "page.delete", "page", id);
  revalidatePath("/admin/content");
  return ok;
}

export async function saveFaqAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const id = String(formData.get("id") ?? "");
  const data = {
    question: String(formData.get("question") ?? ""),
    answer: String(formData.get("answer") ?? ""),
    sortOrder: Number(formData.get("sortOrder") ?? 0),
    isActive: formData.get("isActive") === "on",
  };
  if (id) await prisma.faq.update({ where: { id }, data });
  else await prisma.faq.create({ data });
  await logAdminAction(admin.id, id ? "faq.update" : "faq.create", "faq", id);
  revalidatePath("/admin/content");
  return ok;
}

export async function deleteFaqAction(id: string): Promise<ActionResult> {
  await requireAdmin("content");
  await prisma.faq.delete({ where: { id } });
  revalidatePath("/admin/content");
  return ok;
}

// ---------- Blog ----------

export async function saveBlogPostAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { ok: false, error: "Title required" };
  const data = {
    title,
    slug: id ? undefined : slugify(title),
    excerpt: String(formData.get("excerpt") ?? "") || null,
    content: String(formData.get("content") ?? "") || null,
    image: String(formData.get("image") ?? "") || null,
    tags: String(formData.get("tags") ?? "") || null,
    isPublished: formData.get("isPublished") === "on",
    publishedAt: formData.get("isPublished") === "on" ? new Date() : null,
  };
  if (id) {
    await prisma.blogPost.update({ where: { id }, data });
    await logAdminAction(admin.id, "blog.update", "blogPost", id);
  } else {
    await prisma.blogPost.create({ data: data as never });
    await logAdminAction(admin.id, "blog.create", "blogPost", data.slug);
  }
  revalidatePath("/admin/content");
  revalidatePath("/blog", "layout");
  return ok;
}

export async function deleteBlogPostAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  await prisma.blogPost.delete({ where: { id } });
  await logAdminAction(admin.id, "blog.delete", "blogPost", id);
  revalidatePath("/admin/content");
  revalidatePath("/blog", "layout");
  return ok;
}

export async function saveHeroSlideAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("banners");
  const id = String(formData.get("id") ?? "");
  const data = {
    eyebrow: String(formData.get("eyebrow") ?? "") || null,
    title: String(formData.get("title") ?? ""),
    subtitle: String(formData.get("subtitle") ?? "") || null,
    image: String(formData.get("image") ?? "") || null,
    priceTag: String(formData.get("priceTag") ?? "") || null,
    itemLabel: String(formData.get("itemLabel") ?? "") || null,
    ctaText: String(formData.get("ctaText") ?? "") || null,
    ctaLink: String(formData.get("ctaLink") ?? "") || null,
    sortOrder: Number(formData.get("sortOrder") ?? 0),
    isActive: formData.get("isActive") === "on",
  };
  if (id) await prisma.heroSlide.update({ where: { id }, data });
  else await prisma.heroSlide.create({ data });
  await logAdminAction(admin.id, id ? "hero.update" : "hero.create", "heroSlide", id);
  revalidatePath("/admin/banners");
  revalidatePath("/", "layout");
  return ok;
}

export async function deleteHeroSlideAction(id: string): Promise<ActionResult> {
  await requireAdmin("banners");
  await prisma.heroSlide.delete({ where: { id } });
  revalidatePath("/admin/banners");
  return ok;
}

export async function saveBannerAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("banners");
  const id = String(formData.get("id") ?? "");
  const data = {
    title: String(formData.get("title") ?? "") || null,
    image: String(formData.get("image") ?? ""),
    mobileImage: String(formData.get("mobileImage") ?? "") || null,
    link: String(formData.get("link") ?? "") || null,
    placement: String(formData.get("placement") ?? "home"),
    sortOrder: Number(formData.get("sortOrder") ?? 0),
    isActive: formData.get("isActive") === "on",
  };
  if (id) await prisma.banner.update({ where: { id }, data });
  else await prisma.banner.create({ data });
  await logAdminAction(admin.id, id ? "banner.update" : "banner.create", "banner", id);
  revalidatePath("/admin/banners");
  return ok;
}

export async function deleteBannerAction(id: string): Promise<ActionResult> {
  await requireAdmin("banners");
  await prisma.banner.delete({ where: { id } });
  revalidatePath("/admin/banners");
  return ok;
}

export async function toggleHomepageSectionAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const s = await prisma.homepageSection.findUnique({ where: { id } });
  if (s) {
    await prisma.homepageSection.update({ where: { id }, data: { isActive: !s.isActive } });
    await logAdminAction(admin.id, "homepage.toggle", "homepageSection", id);
    revalidatePath("/", "layout");
    revalidatePath("/admin/content");
  }
  return ok;
}

export async function reorderHomepageSectionAction(id: string, direction: "up" | "down"): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const sections = await prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } });
  const idx = sections.findIndex((s) => s.id === id);
  if (idx === -1) return { ok: false, error: "Not found" };
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sections.length) return ok;
  const a = sections[idx];
  const b = sections[swapIdx];
  await prisma.$transaction([
    prisma.homepageSection.update({ where: { id: a.id }, data: { sortOrder: b.sortOrder } }),
    prisma.homepageSection.update({ where: { id: b.id }, data: { sortOrder: a.sortOrder } }),
  ]);
  await logAdminAction(admin.id, "homepage.reorder", "homepageSection", id, { direction });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  return ok;
}

export async function saveReelsConfigAction(sectionId: string, reels: unknown[]): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const s = await prisma.homepageSection.findUnique({ where: { id: sectionId } });
  if (!s) return { ok: false, error: "Section not found" };
  const clean = (Array.isArray(reels) ? reels : []).map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    return {
      id: String(o.id ?? `reel-${i + 1}`),
      creator: String(o.creator ?? ""),
      city: String(o.city ?? ""),
      title: String(o.title ?? ""),
      views: String(o.views ?? ""),
      productId: Number(o.productId ?? 0),
      thumb: String(o.thumb ?? ""),
      quote: String(o.quote ?? ""),
      video: String(o.video ?? ""),
    };
  });
  const config = { ...((s.config as Record<string, unknown>) ?? {}), reels: clean };
  await prisma.homepageSection.update({ where: { id: sectionId }, data: { config } });
  await logAdminAction(admin.id, "reels.update", "homepageSection", sectionId);
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  return ok;
}

export async function saveMenuItemAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const id = String(formData.get("id") ?? "");
  const data = {
    label: String(formData.get("label") ?? ""),
    url: String(formData.get("url") ?? ""),
    location: String(formData.get("location") ?? "header"),
    sortOrder: Number(formData.get("sortOrder") ?? 0),
    isActive: formData.get("isActive") === "on",
  };
  if (id) await prisma.menuItem.update({ where: { id }, data });
  else await prisma.menuItem.create({ data });
  await logAdminAction(admin.id, id ? "menu.update" : "menu.create", "menuItem", id);
  revalidatePath("/admin/content");
  revalidatePath("/", "layout");
  return ok;
}

export async function deleteMenuItemAction(id: string): Promise<ActionResult> {
  await requireAdmin("content");
  await prisma.menuItem.delete({ where: { id } });
  revalidatePath("/admin/content");
  revalidatePath("/", "layout");
  return ok;
}

export async function saveCityAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("settings");
  const id = String(formData.get("id") ?? "");
  const data = {
    name: String(formData.get("name") ?? ""),
    province: String(formData.get("province") ?? "") || null,
    days: String(formData.get("days") ?? "") || null,
    courier: String(formData.get("courier") ?? "") || null,
    fee: Number(formData.get("fee") ?? 0),
    sortOrder: Number(formData.get("sortOrder") ?? 0),
    isActive: formData.get("isActive") === "on",
  };
  if (id) await prisma.city.update({ where: { id }, data });
  else await prisma.city.create({ data });
  await logAdminAction(admin.id, id ? "city.update" : "city.create", "city", id);
  revalidatePath("/admin/settings");
  return ok;
}

export async function deleteCityAction(id: string): Promise<ActionResult> {
  await requireAdmin("settings");
  await prisma.city.delete({ where: { id } });
  revalidatePath("/admin/settings");
  return ok;
}

export async function saveSettingsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("settings");
  const keys = ["storeName", "storeTagline", "currency", "freeShippingThreshold", "defaultShippingFee", "whatsappNumber", "whatsappMessage", "supportEmail", "supportPhone", "address", "announcementText", "announcementEnabled", "shopFiltersEnabled", "codEnabled",
    "taxEnabled", "taxRate", "taxLabel", "storeDomain", "customDomains", "orderPrefix", "guestCheckout", "notesAtCheckout",
    "storeLogo", "storeFavicon", "storeDescription",
    "whatsappApiUrl", "whatsappApiToken", "smsProviderUrl", "smsApiKey", "smtpUrl", "emailFrom",
    "loyaltyEnabled", "loyaltyPointsPerRs", "walletEnabled"];
  for (const key of keys) {
    // Skip keys not submitted by this form — each settings page posts only its
    // own fields, so absent keys must keep their stored value, not be wiped.
    if (!formData.has(key)) continue;
    const value = String(formData.get(key) ?? "");
    await prisma.storeSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await logAdminAction(admin.id, "settings.update", "settings");
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/settings/store");
  return ok;
}

export async function adjustStockAction(productId: string, variantId: string | null, change: number, reason: string): Promise<ActionResult> {
  const admin = await requireAdmin("inventory");
  await prisma.$transaction(async (tx) => {
    if (variantId) {
      await tx.productVariant.update({ where: { id: variantId }, data: { stock: { increment: change } } });
    } else {
      await tx.product.update({ where: { id: productId }, data: { stock: { increment: change } } });
    }
    await tx.inventoryLog.create({
      data: { productId, variantId, change, reason: reason || "Manual adjustment", refType: "manual" },
    });
  });
  await logAdminAction(admin.id, "inventory.adjust", "product", productId, { change, reason });
  // Low-stock automation — evaluate the new level against rule thresholds
  const entity = variantId
    ? await prisma.productVariant.findUnique({ where: { id: variantId }, select: { stock: true } })
    : await prisma.product.findUnique({ where: { id: productId }, select: { stock: true } });
  fireTrigger("low_stock", "product", productId, `low_stock:${productId}`, `Stock adjusted to ${entity?.stock ?? "?"}`, { threshold: entity?.stock ?? 0 }).catch(() => {});
  revalidatePath("/admin/inventory");
  return ok;
}

const MODERATION_STATUSES = ["new", "in_review", "quoted", "approved", "rejected", "resolved", "closed"];

export async function moderateCorporateAction(id: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin("corporate");
  if (!MODERATION_STATUSES.includes(status)) return { ok: false, error: "Invalid status" };
  await prisma.corporateQuote.update({ where: { id }, data: { status } });
  await logAdminAction(admin.id, "corporate.status", "corporateQuote", id);
  revalidatePath("/admin/corporate");
  return ok;
}

export async function moderateRmaAction(id: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin("corporate");
  if (!MODERATION_STATUSES.includes(status)) return { ok: false, error: "Invalid status" };
  await prisma.rmaRequest.update({ where: { id }, data: { status } });
  await logAdminAction(admin.id, "rma.status", "rmaRequest", id);
  revalidatePath("/admin/corporate");
  return ok;
}

// ---------- SEO Redirects ----------

export async function saveRedirectAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const from = String(formData.get("from") ?? "").trim();
  const to = String(formData.get("to") ?? "").trim();
  if (!from.startsWith("/") || !to.startsWith("/")) return { ok: false, error: "Paths must start with /" };
  if (from === to) return { ok: false, error: "From and to are the same" };
  const permanent = formData.get("permanent") !== "false";
  await prisma.redirect.upsert({
    where: { from },
    update: { to, permanent },
    create: { from, to, permanent },
  });
  await logAdminAction(admin.id, "redirect.save", "redirect", from, { to });
  revalidatePath("/admin/content");
  return ok;
}

export async function deleteRedirectAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  await prisma.redirect.delete({ where: { id } });
  await logAdminAction(admin.id, "redirect.delete", "redirect", id);
  revalidatePath("/admin/content");
  return ok;
}

// ---------- Customers ----------

export async function updateCustomerAction(id: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) return { ok: false, error: "Customer not found" };
  await prisma.customer.update({
    where: { id },
    data: {
      notes: String(formData.get("notes") ?? "") || null,
      tags: String(formData.get("tags") ?? "").trim() || null,
      isActive: formData.get("isActive") !== "false",
    },
  });
  await logAdminAction(admin.id, "customer.update", "customer", id);
  revalidatePath(`/admin/customers/${id}`);
  revalidatePath("/admin/customers");
  return ok;
}

// Customer blocklist — blocked customers can't check out (phone-matched at order time)
export async function toggleCustomerBlockAction(id: string, reason?: string): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  const c = await prisma.customer.findUnique({ where: { id } });
  if (!c) return { ok: false, error: "Not found" };
  await prisma.customer.update({ where: { id }, data: { blocked: !c.blocked, blockedReason: !c.blocked ? (reason ?? null) : null } });
  await logAdminAction(admin.id, c.blocked ? "customer.unblock" : "customer.block", "customer", id, { reason });
  revalidatePath(`/admin/customers/${id}`);
  revalidatePath("/admin/customers");
  return ok;
}

export async function deleteCustomerAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  const orders = await prisma.order.count({ where: { customerId: id } });
  if (orders > 0) return { ok: false, error: `Customer has ${orders} orders — deactivate instead of deleting` };
  await prisma.customer.delete({ where: { id } });
  await logAdminAction(admin.id, "customer.delete", "customer", id);
  revalidatePath("/admin/customers");
  return ok;
}
// ---------- Integrations / Pixels ----------

const INTEGRATION_KEYS = [
  "metaPixelId",
  "metaCapiToken",
  "ga4MeasurementId",
  "gtmId",
  "tiktokPixelId",
  "googleSiteVerification",
  "bingSiteVerification",
  "customHeadHtml",
];

export async function saveIntegrationsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("integrations");
  for (const key of INTEGRATION_KEYS) {
    const value = String(formData.get(key) ?? "").trim();
    await prisma.storeSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await logAdminAction(admin.id, "integrations.update", "settings");
  revalidatePath("/", "layout");
  revalidatePath("/admin/integrations");
  return ok;
}
