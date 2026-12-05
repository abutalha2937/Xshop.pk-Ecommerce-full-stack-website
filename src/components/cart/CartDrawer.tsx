"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Trash2, ShoppingBag, Truck } from "lucide-react";
import { formatPKR } from "@/lib/utils";
import { updateCartItemAction, removeCartItemAction } from "@/features/cart/actions";
import { useCartStore } from "@/store/cart";
import { useRouter } from "next/navigation";

type DrawerItem = {
  id: string;
  productId: string;
  variantId: string | null;
  qty: number;
  title: string;
  variantName: string | null;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  slug: string;
};

const FREE_SHIPPING_THRESHOLD = 3000;

export default function CartDrawer({
  open,
  onClose,
  freeShippingThreshold = FREE_SHIPPING_THRESHOLD,
}: {
  open: boolean;
  onClose: () => void;
  freeShippingThreshold?: number;
}) {
  const [items, setItems] = useState<DrawerItem[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const setCart = useCartStore((s) => s.setCart);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart");
      const data = await res.json();
      setItems(data.items ?? []);
      setCart(data.count ?? 0, data.total ?? 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const savings = items.reduce(
    (s, i) => s + i.qty * Math.max(0, (i.compareAtPrice ?? i.price) - i.price),
    0
  );
  const shippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const remaining = Math.max(0, freeShippingThreshold - subtotal);

  const changeQty = async (item: DrawerItem, delta: number) => {
    const qty = item.qty + delta;
    if (qty <= 0) {
      await removeCartItemAction(item.id);
    } else {
      await updateCartItemAction(item.id, qty);
    }
    await load();
    router.refresh();
  };

  const remove = async (item: DrawerItem) => {
    await removeCartItemAction(item.id);
    await load();
    router.refresh();
  };

  return (
    <>
      <div
        className={`fixed inset-0 bg-brand-graphite/60 backdrop-blur-xs z-50 transition-opacity duration-200 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed top-0 right-0 bottom-0 w-full max-w-md bg-white z-50 shadow-2xl transition-transform duration-300 flex flex-col ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <h3 className="font-display font-extrabold text-lg">Shopping Cart</h3>
            <span className="px-2 py-0.5 rounded-full bg-brand-muted text-brand-graphite text-xs font-bold">
              {items.reduce((s, i) => s + i.qty, 0)} items
            </span>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-brand-muted">
            <X className="w-5 h-5" />
          </button>
        </div>

        {savings > 0 && (
          <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center justify-between">
            <span>You&apos;re saving {formatPKR(savings)} on this order</span>
            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-600 text-white">XSHOP DEAL</span>
          </div>
        )}

        <div className="px-5 py-3 bg-brand-surface border-b border-brand-border">
          <p className="text-xs font-semibold mb-1.5">
            {remaining > 0
              ? `Add ${formatPKR(remaining)} more for FREE Nationwide Express Delivery!`
              : "🎉 You've unlocked FREE Nationwide Express Delivery!"}
          </p>
          <div className="w-full h-2 bg-brand-border rounded-full overflow-hidden">
            <div className="h-full bg-brand-red transition-all duration-300" style={{ width: `${shippingProgress}%` }} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {loading ? (
            <p className="text-sm text-gray-500 text-center py-8">Loading cart…</p>
          ) : items.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="font-bold text-sm text-gray-600">Your cart is empty</p>
              <Link href="/shop" onClick={onClose} className="inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">
                Explore Products
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex gap-3 p-3 rounded-2xl border border-brand-border bg-white">
                {item.image && (
                  <Image src={item.image} alt={item.title} width={80} height={80} className="w-20 h-20 rounded-xl object-cover bg-brand-surface border border-brand-border shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <Link href={`/product/${item.slug}`} onClick={onClose} className="text-sm font-bold line-clamp-2 hover:text-brand-red">
                    {item.title}
                  </Link>
                  {item.variantName && <p className="text-[11px] text-gray-500 mt-0.5">{item.variantName}</p>}
                  <div className="flex items-center justify-between mt-1.5">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => changeQty(item, -1)} className="w-7 h-7 rounded-lg bg-brand-surface border border-brand-border text-sm font-extrabold">−</button>
                      <span className="text-xs font-extrabold w-6 text-center">{item.qty}</span>
                      <button onClick={() => changeQty(item, 1)} className="w-7 h-7 rounded-lg bg-brand-surface border border-brand-border text-sm font-extrabold">+</button>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold">{formatPKR(item.price * item.qty)}</p>
                      {item.compareAtPrice && item.compareAtPrice > item.price && (
                        <p className="text-[10px] text-gray-400 line-through">{formatPKR(item.compareAtPrice * item.qty)}</p>
                      )}
                    </div>
                  </div>
                </div>
                <button onClick={() => remove(item)} className="self-start p-1.5 text-gray-400 hover:text-brand-red transition">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-brand-border bg-white space-y-3">
            <div className="flex justify-between text-sm font-extrabold">
              <span>Subtotal</span>
              <span className="text-brand-red">{formatPKR(subtotal)}</span>
            </div>
            <p className="text-[11px] text-gray-500 flex items-center gap-1">
              <Truck className="w-3.5 h-3.5" /> Cash on Delivery available at checkout
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link href="/cart" onClick={onClose} className="py-3 bg-brand-surface hover:bg-brand-graphite text-brand-graphite hover:text-white border border-brand-border font-bold text-xs rounded-xl transition text-center">
                View Full Cart
              </Link>
              <Link href="/checkout" onClick={onClose} className="py-3 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-xs rounded-xl shadow-md transition text-center">
                Checkout COD →
              </Link>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
