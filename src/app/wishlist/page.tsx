import { getSessionToken, getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ProductCard, { type ProductCardData } from "@/components/products/ProductCard";
import { Heart } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const token = await getSessionToken("wishlist");
  const customer = await getCustomerSession();
  const items = customer || token
    ? await prisma.wishlistItem.findMany({
        where: customer ? { customerId: customer.id } : { sessionToken: token },
        include: {
          product: {
            include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, brand: true, category: true },
          },
        },
      })
    : [];
  const products = items.map((i) => i.product).filter((p) => p.status === "published");

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display font-extrabold text-3xl mb-2 flex items-center gap-2"><Heart className="w-7 h-7 text-brand-red" /> My Wishlist</h1>
      <p className="text-sm text-gray-500 mb-8">{products.length} saved item{products.length === 1 ? "" : "s"}</p>
      {products.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-16 text-center">
          <p className="font-extrabold text-lg">Your wishlist is empty</p>
          <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Explore Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p as ProductCardData} wishlisted />
          ))}
        </div>
      )}
    </div>
  );
}
