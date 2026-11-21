"use client";

import Link from "next/link";
import { Home, Store, LayoutGrid, ShoppingBag, MapPin } from "lucide-react";
import { useCartStore } from "@/store/cart";

export default function MobileDock({ cartCount }: { cartCount: number }) {
  const count = useCartStore((s) => s.count) || cartCount;
  const setCartOpen = useCartStore((s) => s.setCartOpen);

  const cls = "flex flex-col items-center justify-center py-1 text-brand-graphite hover:text-brand-red";

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-brand-border shadow-dock px-2 pt-1.5 safe-bottom-dock">
      <div className="grid grid-cols-5 items-center text-center">
        <Link href="/" className={cls}>
          <Home className="w-5 h-5" /><span className="text-[10px] font-semibold mt-0.5">Home</span>
        </Link>
        <Link href="/shop" className={cls}>
          <Store className="w-5 h-5" /><span className="text-[10px] font-semibold mt-0.5">Shop All</span>
        </Link>
        <Link href="/categories" className={cls}>
          <LayoutGrid className="w-5 h-5" /><span className="text-[10px] font-semibold mt-0.5">Collections</span>
        </Link>
        <button onClick={() => setCartOpen(true)} className={cls}>
          <span className="relative">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-brand-red text-white text-[9px] font-extrabold flex items-center justify-center">
              {count}
            </span>
          </span>
          <span className="text-[10px] font-semibold mt-0.5">Cart</span>
        </button>
        <Link href="/track-order" className={cls}>
          <MapPin className="w-5 h-5" /><span className="text-[10px] font-semibold mt-0.5">Track</span>
        </Link>
      </div>
    </nav>
  );
}
