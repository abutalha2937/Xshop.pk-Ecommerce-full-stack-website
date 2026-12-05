"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { productSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { requireAdmin, logAdminAction } from "./auth";

async function uniqueSlug(base: string, excludeId?: string) {
  const slug = slugify(base) || "product";
  let i = 1;
  while (true) {
    const existing = await prisma.product.findFirst({ where: { slug: i === 1 ? slug : `${slug}-${i}`, id: excludeId ? { not: excludeId } : undefined } });
    if (!existing) return i === 1 ? slug : `${slug}-${i}`;
    i++;
  }
}

export async function saveProductAction(_prev: unknown, formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdmin("products");
  const id = String(formData.get("id") ?? "");
  const variantsRaw = String(formData.get("variants") ?? "[]");
  const imagesRaw = String(formData.get("images") ?? "[]");
  const specsRaw = String(formData.get("specs") ?? "{}");
  const reelsRaw = String(formData.get("reels") ?? "[]");

  let variants: { id?: string; name: string; sku?: string; price?: number | null; stock: number; isActive?: boolean }[] = [];
  let images: (string | { url: string; hl?: boolean })[] = [];
  let specs: Record<string, string> = {};
  let reels: { video?: string; poster?: string; title?: string; creator?: string; city?: string }[] = [];
  try { variants = JSON.parse(variantsRaw); } catch { /* keep empty */ }
  try { images = JSON.parse(imagesRaw); } catch { /* keep empty */ }
  try { specs = JSON.parse(specsRaw); } catch { /* keep empty */ }
  try { reels = JSON.parse(reelsRaw); } catch { /* keep empty */ }

  const parsed = productSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    sku: String(formData.get("sku") ?? ""),
    barcode: String(formData.get("barcode") ?? ""),
    brandId: String(formData.get("brandId") ?? "") || null,
    categoryId: String(formData.get("categoryId") ?? "") || null,
    shortDesc: String(formData.get("shortDesc") ?? ""),
    description: String(formData.get("description") ?? ""),
    price: Number(formData.get("price") ?? 0),
    compareAtPrice: formData.get("compareAtPrice") ? Number(formData.get("compareAtPrice")) : null,
    costPrice: formData.get("costPrice") ? Number(formData.get("costPrice")) : null,
    stock: Number(formData.get("stock") ?? 0),
    status: String(formData.get("status") ?? "draft"),
    isFeatured: formData.get("isFeatured") === "on",
    isBestSeller: formData.get("isBestSeller") === "on",
    isNewArrival: formData.get("isNewArrival") === "on",
    isOnSale: formData.get("isOnSale") === "on",
    warranty: String(formData.get("warranty") ?? ""),
    seoTitle: String(formData.get("seoTitle") ?? ""),
    seoDesc: String(formData.get("seoDesc") ?? ""),
    specs,
    variants,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid product" };
  const d = parsed.data;

  const data = {
    title: d.title,
    slug: id ? undefined : await uniqueSlug(d.title),
    sku: d.sku || null,
    barcode: d.barcode || null,
    brandId: d.brandId,
    categoryId: d.categoryId,
    shortDesc: d.shortDesc || null,
    description: d.description,
    specs: d.specs ?? {},
    price: d.price,
    compareAtPrice: d.compareAtPrice || null,
    costPrice: d.costPrice || null,
    stock: d.stock,
    status: d.status,
    isFeatured: !!d.isFeatured,
    isBestSeller: !!d.isBestSeller,
    isNewArrival: !!d.isNewArrival,
    isOnSale: !!d.isOnSale || (!!d.compareAtPrice && d.compareAtPrice > d.price),
    warranty: d.warranty || null,
    seoTitle: d.seoTitle || null,
    seoDesc: d.seoDesc || null,
  };

  let productId = id;
  if (id) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return { ok: false, error: "Product not found" };
    await prisma.product.update({ where: { id }, data });
    // sync variants: delete removed, upsert rest
    const keepIds = (d.variants ?? []).map((v) => v.id).filter(Boolean) as string[];
    await prisma.productVariant.deleteMany({ where: { productId: id, id: { notIn: keepIds.length ? keepIds : ["none"] } } });
    for (const v of d.variants ?? []) {
      if (v.id) {
        await prisma.productVariant.update({
          where: { id: v.id },
          data: { name: v.name, sku: v.sku || null, price: v.price ?? null, stock: v.stock, isActive: v.isActive ?? true },
        });
      } else {
        await prisma.productVariant.create({
          data: { productId: id, name: v.name, sku: v.sku || null, price: v.price ?? null, stock: v.stock, isActive: v.isActive ?? true },
        });
      }
    }
  } else {
    const created = await prisma.product.create({
      data: { ...data, slug: data.slug as string },
    });
    productId = created.id;
    for (const v of d.variants ?? []) {
      await prisma.productVariant.create({
        data: { productId, name: v.name, sku: v.sku || null, price: v.price ?? null, stock: v.stock, isActive: v.isActive ?? true },
      });
    }
  }

  // sync images (ordered list)
  await prisma.productImage.deleteMany({ where: { productId } });
  for (let i = 0; i < images.length; i++) {
    const entry = images[i];
    const url = (typeof entry === "string" ? entry : entry?.url ?? "").trim();
    const hl = typeof entry === "string" ? false : !!entry?.hl;
    if (url) {
      await prisma.productImage.create({ data: { productId, url, sortOrder: i, isHighlight: hl } });
    }
  }

  // sync review reels (ordered list, video required)
  await prisma.productReel.deleteMany({ where: { productId } });
  for (let i = 0; i < reels.length; i++) {
    const r = reels[i];
    const video = (r?.video ?? "").trim();
    if (!video) continue;
    await prisma.productReel.create({
      data: {
        productId,
        video,
        poster: (r.poster ?? "").trim() || null,
        title: (r.title ?? "").trim() || null,
        creator: (r.creator ?? "").trim() || null,
        city: (r.city ?? "").trim() || null,
        sortOrder: i,
      },
    });
  }

  await logAdminAction(admin.id, id ? "product.update" : "product.create", "product", productId);
  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/products/${productId}`);
  return { ok: true };
}

export async function deleteProductAction(productId: string) {
  const admin = await requireAdmin("products");
  await prisma.product.delete({ where: { id: productId } });
  await logAdminAction(admin.id, "product.delete", "product", productId);
  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function duplicateProductAction(productId: string) {
  const admin = await requireAdmin("products");
  const p = await prisma.product.findUnique({
    where: { id: productId },
    include: { images: true, variants: true },
  });
  if (!p) return;
  const slug = await uniqueSlug(p.title + " copy");
  const copy = await prisma.product.create({
    data: {
      title: p.title + " (Copy)",
      slug,
      sku: p.sku ? p.sku + "-C" : null,
      brandId: p.brandId,
      categoryId: p.categoryId,
      shortDesc: p.shortDesc,
      description: p.description,
      specs: p.specs as object,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      costPrice: p.costPrice,
      stock: p.stock,
      status: "draft",
      warranty: p.warranty,
      seoTitle: p.seoTitle,
      seoDesc: p.seoDesc,
      images: { create: p.images.map((i) => ({ url: i.url, alt: i.alt, sortOrder: i.sortOrder, isHighlight: i.isHighlight })) },
      variants: { create: p.variants.map((v) => ({ name: v.name, sku: v.sku, price: v.price, stock: v.stock, isActive: v.isActive })) },
    },
  });
  await logAdminAction(admin.id, "product.duplicate", "product", copy.id);
  revalidatePath("/admin/products");
  redirect(`/admin/products/${copy.id}`);
}

export async function bulkProductAction(productIds: string[], action: "delete" | "publish" | "unpublish" | "featured") {
  const admin = await requireAdmin("products");
  if (action === "delete") {
    await prisma.product.deleteMany({ where: { id: { in: productIds } } });
  } else if (action === "publish") {
    await prisma.product.updateMany({ where: { id: { in: productIds } }, data: { status: "published" } });
  } else if (action === "unpublish") {
    await prisma.product.updateMany({ where: { id: { in: productIds } }, data: { status: "draft" } });
  } else if (action === "featured") {
    await prisma.product.updateMany({ where: { id: { in: productIds } }, data: { isFeatured: true } });
  }
  await logAdminAction(admin.id, `product.bulk.${action}`, "product", productIds.join(","));
  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
}
