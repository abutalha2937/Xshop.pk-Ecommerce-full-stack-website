"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/cart";

export default function CartBadgeSync({
  count,
  total,
  wishlistCount,
}: {
  count: number;
  total: number;
  wishlistCount: number;
}) {
  const setCart = useCartStore((s) => s.setCart);
  const setWishlistCount = useCartStore((s) => s.setWishlistCount);

  useEffect(() => {
    setCart(count, total);
    setWishlistCount(wishlistCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, total, wishlistCount]);

  return null;
}
