"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart, Zap } from "lucide-react";
import { addToCartAction } from "@/features/cart/actions";
import { toggleWishlistAction } from "@/features/wishlist/actions";
import { trackAddToCart } from "@/lib/analytics";
import { useCartStore } from "@/store/cart";

export default function PurchasePanel({
  productId,
  productTitle,
  basePrice,
  variants,
  maxStock,
  outOfStock,
  initialWishlisted,
}: {
  productId: string;
  productTitle: string;
  basePrice: number;
  variants: { id: string; name: string; stock: number; price: number | null }[];
  maxStock: number;
  outOfStock: boolean;
  initialWishlisted: boolean;
}) {
  const [variantId, setVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [pending, startTransition] = useTransition();
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  const setCartOpen = useCartStore((s) => s.setCartOpen);

  const selected = variants.find((v) => v.id === variantId);
  const available = selected ? selected.stock : maxStock;

  const doAdd = async (thenCheckout: boolean) => {
    startTransition(async () => {
      const res = await addToCartAction(productId, variantId, qty);
      if (res.ok) {
        trackAddToCart([{ id: productId, name: productTitle, price: selected?.price ?? basePrice, qty, variant: selected?.name ?? null }]);
        setMsg(thenCheckout ? null : "Added to cart!");
        router.refresh();
        if (thenCheckout) router.push("/checkout");
        else setCartOpen(true);
      } else {
        setMsg(res.error ?? "Could not add to cart");
      }
    });
  };

  const wish = () => {
    startTransition(async () => {
      const res = await toggleWishlistAction(productId);
      if (res.ok) {
        setWishlisted(res.wishlisted);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      {variants.length > 0 && (
        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
            Edition / Option: <span className="text-brand-red">{selected?.name ?? "—"}</span>
          </label>
          <div className="flex flex-wrap gap-2.5">
            {variants.map((v) => (
              <button
                key={v.id}
                onClick={() => { setVariantId(v.id); setQty(1); }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition ${
                  variantId === v.id ? "bg-brand-graphite text-white border-brand-graphite" : "bg-white text-brand-graphite border-brand-border hover:border-brand-graphite"
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3 pt-1">
        <div className="flex gap-3">
          <div className="flex items-center justify-between bg-brand-surface border border-brand-border rounded-full px-3 py-2">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-8 h-8 rounded-lg hover:bg-white font-extrabold text-base">−</button>
            <span className="px-4 font-extrabold text-sm">{qty}</span>
            <button onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))} className="w-8 h-8 rounded-lg hover:bg-white font-extrabold text-base">+</button>
          </div>

          <button
            onClick={() => doAdd(false)}
            disabled={pending || outOfStock || available <= 0}
            className="flex-1 py-3.5 px-6 bg-brand-graphite hover:bg-brand-graphite-light text-white font-extrabold text-sm rounded-full transition disabled:opacity-50"
          >
            {pending ? "Adding…" : "Add to Cart"}
          </button>
          <button
            onClick={wish}
            aria-label="Wishlist"
            className={`px-4 rounded-full border transition ${
              wishlisted ? "bg-brand-red text-white border-brand-red" : "bg-white text-brand-graphite border-brand-border hover:border-brand-red hover:text-brand-red"
            }`}
          >
            <Heart className={`w-5 h-5 ${wishlisted ? "fill-current" : ""}`} />
          </button>
        </div>
        <button
          onClick={() => doAdd(true)}
          disabled={pending || outOfStock || available <= 0}
          className="w-full py-4 px-6 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-full shadow-lg shadow-brand-red/25 transition disabled:opacity-50"
        >
          <span className="inline-flex items-center gap-1.5"><Zap className="w-4 h-4" /> Buy COD Now</span>
        </button>
      </div>
      {msg && <p className="text-xs font-bold text-brand-red">{msg}</p>}
    </div>
  );
}
