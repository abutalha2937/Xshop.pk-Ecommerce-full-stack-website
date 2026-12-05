import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSetting } from "@/lib/settings";

// Google Merchant Center / Meta & TikTok catalogue feed (RSS 2.0 + g: namespace).
// Subscribe in Merchant Center → Feeds → URL: https://<domain>/feed/products.xml

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export const dynamic = "force-dynamic";

export async function GET() {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://xshop.pk").replace(/\/$/, "");
  const storeName = await getSetting("storeName", "XSHOP.PK");
  const shippingFee = parseInt(await getSetting("defaultShippingFee", "0"), 10) || 0;

  const products = await prisma.product.findMany({
    where: { status: "published" },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, brand: true, category: true, variants: { where: { isActive: true } } },
    take: 5000,
  });

  const items = products.map((p) => {
    const totalStock = p.variants.length ? p.variants.reduce((s, v) => s + v.stock, 0) : p.stock;
    const desc = esc((p.shortDesc ?? p.description ?? p.title).slice(0, 5000));
    const imageUrl = p.images[0]?.url
      ? p.images[0].url.startsWith("http") ? p.images[0].url : `${base}${p.images[0].url}`
      : "";
    return `    <item>
      <g:id>${esc(p.id)}</g:id>
      <g:title>${esc(p.title.slice(0, 150))}</g:title>
      <g:description>${desc}</g:description>
      <g:link>${base}/product/${esc(p.slug)}</g:link>
      <g:image_link>${esc(imageUrl)}</g:image_link>
      <g:availability>${totalStock > 0 ? "in_stock" : "out_of_stock"}</g:availability>
      <g:price>${p.price} PKR</g:price>${p.compareAtPrice && p.compareAtPrice > p.price ? `
      <g:sale_price>${p.price} PKR</g:sale_price>` : ""}
      <g:condition>new</g:condition>
      <g:brand>${esc(p.brand?.name ?? storeName)}</g:brand>${p.sku ? `
      <g:mpn>${esc(p.sku)}</g:mpn>` : ""}${p.category ? `
      <g:product_type>${esc(p.category.name)}</g:product_type>` : ""}
      <g:shipping>
        <g:country>PK</g:country>
        <g:price>${shippingFee} PKR</g:price>
      </g:shipping>
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${esc(storeName)} Product Feed</title>
    <link>${base}</link>
    <description>Product catalogue for ${esc(storeName)}</description>
${items.join("\n")}
  </channel>
</rss>`;

  return new NextResponse(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
