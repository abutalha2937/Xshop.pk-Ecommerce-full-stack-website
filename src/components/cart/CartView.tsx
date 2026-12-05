"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2, ShoppingBag } from "lucide-react";
import { formatPKR, discountPct } from "@/lib/utils";
import { updateCartItemAction, removeCartItemAction } from "@/features/cart/actions";

export type CartLine = {
  id: string;
  productId: string;
  slug: string;
  title: string;
  variantName: string | null;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  qty: number;
  stock: number;
};

export default function CartView({ items, subtotal, threshold }: { items: CartLine[]; subtotal: number; threshold: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const savings = items.reduce((s, i) => s + i.qty * Math.max(0, (i.compareAtPrice ?? i.price) - i.price), 0);
  const remaining = Math.max(0, threshold - subtotal);

  const act = (fn: () => Promise<unknown>) => {
    startTransition(async () => {
      await fn();
      router.refresh();
    });
  };

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-14 h-14 text-gray-300 mx-auto mb-4" />
        <h1 className="font-display font-extrabold text-2xl">Your cart is empty</h1>
        <p className="text-sm text-gray-500 mt-2">Browse our collections and add something great.</p>
        <Link href="/shop" className="mt-6 inline-block px-6 py-3 bg-brand-red text-white text-xs font-extrabold rounded-xl">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display font-extrabold text-3xl mb-2">Shopping Cart</h1>
      <p className="text-sm text-gray-500 mb-8">{items.reduce((s, i) => s + i.qty, 0)} items</p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <div key={item.id} className="flex gap-4 p-4 rounded-2xl border border-brand-border bg-white">
              <Link href={`/product/${item.slug}`} className="shrink-0">
                {item.image && (
                  <Image src={item.image} alt={item.title} width={112} height={112} className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover bg-brand-surface border border-brand-border" />
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <Link href={`/product/${item.slug}`} className="font-bold text-sm hover:text-brand-red line-clamp-2">{item.title}</Link>
                {item.variantName && <p className="text-xs text-gray-500 mt-0.5">{item.variantName}</p>}
                <div className="flex items-center gap-2 mt-2 text-xs">
                  <span className="font-extrabold">{formatPKR(item.price)}</span>
                  {item.compareAtPrice && item.compareAtPrice > item.price && (
                    <>
                      <span className="text-gray-400 line-through">{formatPKR(item.compareAtPrice)}</span>
                      <span className="text-emerald-600 font-bold">-{discountPct(item.price, item.compareAtPrice)}%</span>
                    </>
                  )}
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <button
                      disabled={pending}
                      onClick={() => act(() => updateCartItemAction(item.id, item.qty - 1))}
                      className="w-8 h-8 rounded-lg bg-brand-surface border border-brand-border font-extrabold"
                    >−</button>
                    <span className="text-sm font-extrabold w-8 text-center">{item.qty}</span>
                    <button
                      disabled={pending}
                      onClick={() => act(() => updateCartItemAction(item.id, Math.min(item.stock, item.qty + 1)))}
                      className="w-8 h-8 rounded-lg bg-brand-surface border border-brand-border font-extrabold"
                    >+</button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold">{formatPKR(item.price * item.qty)}</span>
                    <button
                      disabled={pending}
                      onClick={() => act(() => removeCartItemAction(item.id))}
                      className="p-2 text-gray-400 hover:text-brand-red transition"
                      aria-label="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="bg-brand-surface border border-brand-border rounded-3xl p-6 space-y-4 sticky top-32">
            <h2 className="font-display font-extrabold text-lg">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600"><span>Subtotal</span><span className="font-bold">{formatPKR(subtotal)}</span></div>
              {savings > 0 && <div className="flex justify-between text-emerald-600 font-bold"><span>You save</span><span>- {formatPKR(savings)}</span></div>}
              <div className="flex justify-between text-gray-600"><span>Shipping</span><span className="font-bold">{remaining > 0 ? formatPKR(250) : "FREE"}</span></div>
              <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-brand-border">
                <span>Total</span><span className="text-brand-red">{formatPKR(subtotal + (remaining > 0 ? 250 : 0))}</span>
              </div>
            </div>
            <Link href="/checkout" className="block w-full py-4 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl text-center transition">
              Proceed to Checkout
            </Link>
            <Link href="/shop" className="block text-center text-xs font-bold text-gray-500 hover:text-brand-graphite">Continue Shopping</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
