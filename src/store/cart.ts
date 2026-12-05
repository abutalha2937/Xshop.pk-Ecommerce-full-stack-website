"use client";

import { create } from "zustand";

type CartState = {
  count: number;
  total: number;
  wishlistCount: number;
  cartOpen: boolean;
  dockHidden: boolean;
  setCart: (count: number, total: number) => void;
  setWishlistCount: (n: number) => void;
  setCartOpen: (open: boolean) => void;
  setDockHidden: (hidden: boolean) => void;
};

export const useCartStore = create<CartState>((set) => ({
  count: 0,
  total: 0,
  wishlistCount: 0,
  cartOpen: false,
  dockHidden: false,
  setCart: (count, total) => set({ count, total }),
  setWishlistCount: (wishlistCount) => set({ wishlistCount }),
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setDockHidden: (dockHidden) => set({ dockHidden }),
}));
