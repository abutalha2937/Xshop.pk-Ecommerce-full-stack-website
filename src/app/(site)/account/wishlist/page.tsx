import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { Heart } from "lucide-react";
import ProductCard, { type ProductCardData } from "@/components/products/ProductCard";
import { getSessionToken } from "@/lib/auth";

export const metadata = { title: "My Wishlist" };

export default async function AccountWishlistPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  // Merge any guest-session wishlist items into the account once — standard
  // "guest wishlist → login merge" behavior.
  const guestToken = await getSessionToken("wishlist");
  if (guestToken) {
    // Drop guest copies of products already in the account wishlist (unique pair),
    // then attach the rest — plain updateMany would throw on duplicates.
    const guestItems = await prisma.wishlistItem.findMany({ where: { sessionToken: guestToken, customerId: null }, select: { id: true, productId: true } });
    const existing = new Set((await prisma.wishlistItem.findMany({ where: { customerId: customer.id }, select: { productId: true } })).map((i) => i.productId));
    const dupes = guestItems.filter((g) => existing.has(g.productId)).map((g) => g.id);
    if (dupes.length) await prisma.wishlistItem.deleteMany({ where: { id: { in: dupes } } });
    await prisma.wishlistItem.updateMany({
      where: { sessionToken: guestToken, customerId: null },
      data: { customerId: customer.id },
    });
  }

  const items = await prisma.wishlistItem.findMany({
    where: { customerId: customer.id },
    include: {
      product: {
        include: { images: { orderBy: { sortOrder: "asc" }, take: 2 }, brand: true, category: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const wishIds = items.map((i) => i.productId);

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <Heart className="w-6 h-6 text-brand-red" /> My Wishlist
        <span className="text-sm font-bold text-gray-400">({items.length})</span>
      </h1>
      {items.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
          <Heart className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-extrabold">Your wishlist is waiting for your favorite products</p>
          <p className="text-xs text-gray-500 mt-1">Tap the heart on any product to save it here.</p>
          <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Browse Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((w) => (
            <ProductCard key={w.id} product={w.product as ProductCardData} wishlisted={wishIds.includes(w.productId)} />
          ))}
        </div>
      )}
    </div>
  );
}
