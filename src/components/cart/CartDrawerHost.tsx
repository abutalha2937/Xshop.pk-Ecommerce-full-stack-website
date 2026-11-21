"use client";

import CartDrawer from "./CartDrawer";
import { useCartStore } from "@/store/cart";

export default function CartDrawerHost({ freeShippingThreshold }: { freeShippingThreshold: number }) {
  const open = useCartStore((s) => s.cartOpen);
  const setCartOpen = useCartStore((s) => s.setCartOpen);
  return <CartDrawer open={open} onClose={() => setCartOpen(false)} freeShippingThreshold={freeShippingThreshold} />;
}
