"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Heart, Zap } from "lucide-react";
import { addToCartAction } from "@/features/cart/actions";
import { toggleWishlistAction } from "@/features/wishlist/actions";
import { trackAddToCart } from "@/lib/analytics";
import { formatPKR } from "@/lib/utils";
import { useCartStore } from "@/store/cart";
import clsx from "clsx";

export default function PurchasePanel({
  productId,
  productTitle,
  productImage,
  basePrice,
  compareAtPrice,
  variants,
  maxStock,
  outOfStock,
  initialWishlisted,
}: {
  productId: string;
  productTitle: string;
  productImage?: string | null;
  basePrice: number;
  compareAtPrice?: number | null;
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
  const [showBar, setShowBar] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const setCartOpen = useCartStore((s) => s.setCartOpen);
  const setDockHidden = useCartStore((s) => s.setDockHidden);

  const selected = variants.find((v) => v.id === variantId);
  const available = selected ? selected.stock : maxStock;
  const barPrice = selected?.price ?? basePrice;

  // Beme-style: once the buy box scrolls out of view on mobile, swap the
  // bottom nav dock for a sticky add-to-cart bar.
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setShowBar(!entry.isIntersecting && entry.boundingClientRect.bottom < 0),
      { threshold: 0 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    setDockHidden(showBar);
    return () => setDockHidden(false);
  }, [showBar, setDockHidden]);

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
    <div ref={panelRef} className="space-y-4">
      {variants.length > 0 && (
        <div>
          <label className="block text-[11px] font-extrabold uppercase tracking-wider mb-1.5">
            Edition / Option: <span className="text-brand-red">{selected?.name ?? "—"}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                onClick={() => { setVariantId(v.id); setQty(1); }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                  variantId === v.id ? "bg-brand-graphite text-white border-brand-graphite" : "bg-white text-brand-graphite border-brand-border hover:border-brand-graphite"
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="flex items-center justify-between bg-brand-surface border border-brand-border rounded-full px-2 py-1">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-6 h-6 rounded-lg hover:bg-white font-extrabold text-sm">−</button>
            <span className="px-2.5 font-extrabold text-xs">{qty}</span>
            <button onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))} className="w-6 h-6 rounded-lg hover:bg-white font-extrabold text-sm">+</button>
          </div>

          <button
            onClick={() => doAdd(false)}
            disabled={pending || outOfStock || available <= 0}
            className="flex-1 py-2.5 px-4 bg-brand-graphite hover:bg-brand-graphite-light text-white font-extrabold text-xs rounded-full transition disabled:opacity-50"
          >
            {pending ? "Adding…" : "Add to Cart"}
          </button>
          <button
            onClick={wish}
            aria-label="Wishlist"
            className={`px-3 rounded-full border transition ${
              wishlisted ? "bg-brand-red text-white border-brand-red" : "bg-white text-brand-graphite border-brand-border hover:border-brand-red hover:text-brand-red"
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
          </button>
        </div>
        <button
          onClick={() => doAdd(true)}
          disabled={pending || outOfStock || available <= 0}
          className="w-full py-2.5 px-4 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-xs rounded-full shadow-lg shadow-brand-red/25 transition disabled:opacity-50"
        >
          <span className="inline-flex items-center gap-1.5"><Zap className="w-3.5 h-3.5" /> Buy COD Now</span>
        </button>
      </div>
      {msg && <p className="text-xs font-bold text-brand-red">{msg}</p>}

      {/* Sticky mobile buy bar — replaces the nav dock once this panel scrolls away */}
      <div
        className={clsx(
          "lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-all duration-300",
          showBar ? "translate-y-0 opacity-100" : "translate-y-[140%] opacity-0 pointer-events-none",
        )}
      >
        <div className="relative mx-auto max-w-md overflow-hidden rounded-[26px] border border-white/15 bg-brand-graphite/80 shadow-[0_16px_48px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl backdrop-saturate-150">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.14] via-white/[0.05] to-transparent" />
          <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
          <div className="relative flex items-center gap-3 p-2.5">
            {productImage && (
              <Image
                src={productImage}
                alt={productTitle}
                width={44}
                height={44}
                className="w-11 h-11 rounded-2xl object-cover border border-white/15 bg-white/10 shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-white/80 truncate">{productTitle}</p>
              <p className="text-sm font-extrabold text-white leading-tight">
                {formatPKR(barPrice)}
                {compareAtPrice && compareAtPrice > barPrice && (
                  <span className="ml-1.5 text-[10px] font-bold text-white/40 line-through">{formatPKR(compareAtPrice)}</span>
                )}
                {qty > 1 && <span className="ml-1.5 text-[10px] font-bold text-white/50">× {qty}</span>}
              </p>
            </div>
            <button
              onClick={() => doAdd(false)}
              disabled={pending || outOfStock || available <= 0}
              className="shrink-0 px-5 py-3 rounded-full bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold shadow-[0_6px_20px_rgba(227,30,36,0.45)] transition disabled:opacity-50"
            >
              {pending ? "Adding…" : outOfStock || available <= 0 ? "Sold Out" : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
