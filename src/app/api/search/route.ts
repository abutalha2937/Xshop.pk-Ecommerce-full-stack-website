import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  if (!(await rateLimit("search", 60, 60_000))) {
    return NextResponse.json({ products: [] }, { status: 429 });
  }
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (q.length < 2) return NextResponse.json({ products: [] });

  const products = await prisma.product.findMany({
    where: {
      status: "published",
      OR: [
        { title: { contains: q } },
        { shortDesc: { contains: q } },
        { sku: { contains: q } },
        { category: { name: { contains: q } } },
        { brand: { name: { contains: q } } },
      ],
    },
    take: 8,
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      category: true,
    },
  });

  return NextResponse.json({
    products: products.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      image: p.images[0]?.url ?? null,
      category: p.category?.name ?? null,
    })),
  });
}
