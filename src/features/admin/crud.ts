"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";
import { requireAdmin, logAdminAction } from "./auth";

type ActionResult = { ok: boolean; error?: string };
const ok: ActionResult = { ok: true };

// ---------- Categories ----------

export async function saveCategoryAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  const admin = await requireAdmin();
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) return { ok: false, error: `${count} products use this category` };
  await prisma.category.delete({ where: { id } });
  await logAdminAction(admin.id, "category.delete", "category", id);
  revalidatePath("/admin/categories");
  return ok;
}

// ---------- Orders ----------

const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"] as const;

export async function updateOrderStatusAction(orderId: string, status: string, note?: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!ORDER_STATUSES.includes(status as never)) return { ok: false, error: "Invalid status" };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status } });
    await tx.orderStatusHistory.create({ data: { orderId, status, note: note || `Status → ${status}` } });
    if ((status === "cancelled" || status === "returned") && order.status !== "cancelled" && order.status !== "returned") {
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
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return ok;
}

export async function updateOrderDetailsAction(orderId: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Not found" };
  await prisma.order.update({
    where: { id: orderId },
    data: {
      courier: String(formData.get("courier") ?? "") || null,
      trackingNumber: String(formData.get("trackingNumber") ?? "") || null,
      adminNotes: String(formData.get("adminNotes") ?? "") || null,
    },
  });
  await logAdminAction(admin.id, "order.update", "order", orderId);
  revalidatePath(`/admin/orders/${orderId}`);
  return ok;
}

// ---------- Coupons ----------

export async function saveCouponAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  const admin = await requireAdmin();
  await prisma.coupon.delete({ where: { id } });
  await logAdminAction(admin.id, "coupon.delete", "coupon", id);
  revalidatePath("/admin/coupons");
  return ok;
}

// ---------- Reviews ----------

export async function moderateReviewAction(reviewId: string, status: "approved" | "rejected"): Promise<ActionResult> {
  const admin = await requireAdmin();
  await prisma.review.update({ where: { id: reviewId }, data: { status } });
  await logAdminAction(admin.id, `review.${status}`, "review", reviewId);
  revalidatePath("/admin/reviews");
  return ok;
}

// ---------- Content ----------

export async function savePageAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  const admin = await requireAdmin();
  await prisma.page.delete({ where: { id } });
  await logAdminAction(admin.id, "page.delete", "page", id);
  revalidatePath("/admin/content");
  return ok;
}

export async function saveFaqAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  await requireAdmin();
  await prisma.faq.delete({ where: { id } });
  revalidatePath("/admin/content");
  return ok;
}

// ---------- Blog ----------

export async function saveBlogPostAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  const admin = await requireAdmin();
  await prisma.blogPost.delete({ where: { id } });
  await logAdminAction(admin.id, "blog.delete", "blogPost", id);
  revalidatePath("/admin/content");
  revalidatePath("/blog", "layout");
  return ok;
}

export async function saveHeroSlideAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  await requireAdmin();
  await prisma.heroSlide.delete({ where: { id } });
  revalidatePath("/admin/banners");
  return ok;
}

export async function saveBannerAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  await requireAdmin();
  await prisma.banner.delete({ where: { id } });
  revalidatePath("/admin/banners");
  return ok;
}

export async function toggleHomepageSectionAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const s = await prisma.homepageSection.findUnique({ where: { id } });
  if (s) {
    await prisma.homepageSection.update({ where: { id }, data: { isActive: !s.isActive } });
    await logAdminAction(admin.id, "homepage.toggle", "homepageSection", id);
    revalidatePath("/", "layout");
    revalidatePath("/admin/content");
  }
  return ok;
}

export async function saveMenuItemAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  await requireAdmin();
  await prisma.menuItem.delete({ where: { id } });
  revalidatePath("/admin/content");
  revalidatePath("/", "layout");
  return ok;
}

export async function saveCityAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  await requireAdmin();
  await prisma.city.delete({ where: { id } });
  revalidatePath("/admin/settings");
  return ok;
}

export async function saveSettingsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const keys = ["storeName", "storeTagline", "currency", "freeShippingThreshold", "defaultShippingFee", "whatsappNumber", "whatsappMessage", "supportEmail", "supportPhone", "address", "announcementText", "codEnabled"];
  for (const key of keys) {
    const value = String(formData.get(key) ?? "");
    await prisma.storeSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await logAdminAction(admin.id, "settings.update", "settings");
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return ok;
}

export async function adjustStockAction(productId: string, variantId: string | null, change: number, reason: string): Promise<ActionResult> {
  const admin = await requireAdmin();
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
  revalidatePath("/admin/inventory");
  return ok;
}

const MODERATION_STATUSES = ["new", "in_review", "quoted", "approved", "rejected", "resolved", "closed"];

export async function moderateCorporateAction(id: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!MODERATION_STATUSES.includes(status)) return { ok: false, error: "Invalid status" };
  await prisma.corporateQuote.update({ where: { id }, data: { status } });
  await logAdminAction(admin.id, "corporate.status", "corporateQuote", id);
  revalidatePath("/admin/corporate");
  return ok;
}

export async function moderateRmaAction(id: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!MODERATION_STATUSES.includes(status)) return { ok: false, error: "Invalid status" };
  await prisma.rmaRequest.update({ where: { id }, data: { status } });
  await logAdminAction(admin.id, "rma.status", "rmaRequest", id);
  revalidatePath("/admin/corporate");
  return ok;
}
// ---------- Integrations / Pixels ----------

const INTEGRATION_KEYS = [
  "metaPixelId",
  "ga4MeasurementId",
  "gtmId",
  "tiktokPixelId",
  "googleSiteVerification",
  "bingSiteVerification",
  "customHeadHtml",
];

export async function saveIntegrationsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  for (const key of INTEGRATION_KEYS) {
    const value = String(formData.get(key) ?? "").trim();
    await prisma.storeSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await logAdminAction(admin.id, "integrations.update", "settings");
  revalidatePath("/", "layout");
  revalidatePath("/admin/integrations");
  return ok;
}
