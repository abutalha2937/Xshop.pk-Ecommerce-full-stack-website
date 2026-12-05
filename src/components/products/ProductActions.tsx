"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Zap } from "lucide-react";
import { addToCartAction } from "@/features/cart/actions";
import { toggleWishlistAction } from "@/features/wishlist/actions";
import { useCartStore } from "@/store/cart";

export default function ProductActions({
  productId,
  variantId,
  compact = false,
  initialWishlisted = false,
}: {
  productId: string;
  slug: string;
  variantId?: string | null;
  compact?: boolean;
  initialWishlisted?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [toast, setToast] = useState<string | null>(null);
  const router = useRouter();
  const setCartOpen = useCartStore((s) => s.setCartOpen);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const add = () => {
    startTransition(async () => {
      const res = await addToCartAction(productId, variantId ?? null, 1);
      if (res.ok) {
        flash("Added to cart!");
        router.refresh();
        if (compact) setCartOpen(true);
      } else {
        flash(res.error ?? "Could not add to cart");
      }
    });
  };

  const buyNow = () => {
    startTransition(async () => {
      const res = await addToCartAction(productId, variantId ?? null, 1);
      if (res.ok) router.push("/checkout");
      else flash(res.error ?? "Could not add to cart");
    });
  };

  const wish = () => {
    startTransition(async () => {
      const res = await toggleWishlistAction(productId);
      if (res.ok) {
        setWishlisted(res.wishlisted);
        flash(res.wishlisted ? "Saved to wishlist" : "Removed from wishlist");
        router.refresh();
      }
    });
  };

  if (compact) {
    return (
      <div className="relative">
        {toast && (
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap bg-brand-graphite text-white text-[10px] font-bold px-2 py-1 rounded-lg z-10">
            {toast}
          </span>
        )}
        <div className="flex gap-1.5">
          <button
            onClick={wish}
            aria-label="Wishlist"
            className={`w-9 h-9 rounded-xl shadow-sm border flex items-center justify-center transition ${
              wishlisted
                ? "bg-brand-red text-white border-brand-red"
                : "bg-white/95 text-brand-graphite border-brand-border hover:text-brand-red hover:border-brand-red"
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
          </button>
          <button
            onClick={add}
            disabled={pending}
            aria-label="Add to cart"
            className="w-9 h-9 rounded-xl bg-white/95 border border-brand-border shadow-sm flex items-center justify-center text-brand-graphite hover:bg-brand-red hover:text-white hover:border-brand-red transition"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {toast && <p className="text-xs font-bold text-emerald-600">{toast}</p>}
      <div className="flex gap-3">
        <button
          onClick={add}
          disabled={pending}
          className="flex-1 py-3.5 px-6 bg-brand-graphite hover:bg-brand-graphite-light text-white font-extrabold text-sm rounded-xl transition disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add to Cart"}
        </button>
        <button
          onClick={buyNow}
          disabled={pending}
          className="flex-1 py-3.5 px-6 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl shadow-lg shadow-brand-red/25 transition disabled:opacity-60"
        >
          <span className="inline-flex items-center gap-1.5"><Zap className="w-4 h-4" /> Buy COD Now</span>
        </button>
        <button
          onClick={wish}
          aria-label="Wishlist"
          className={`px-4 rounded-xl border transition ${
            wishlisted ? "bg-brand-red text-white border-brand-red" : "bg-white text-brand-graphite border-brand-border hover:border-brand-red hover:text-brand-red"
          }`}
        >
          <Heart className={`w-5 h-5 ${wishlisted ? "fill-current" : ""}`} />
        </button>
      </div>
    </div>
  );
}
