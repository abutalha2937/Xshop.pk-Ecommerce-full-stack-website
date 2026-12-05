"use client";

import { useEffect, useRef } from "react";
import { trackViewItem, trackViewCart, trackBeginCheckout, trackPurchase, type TrackItem } from "@/lib/analytics";

export function ViewItemTrack({ item }: { item: { id: string; name: string; price: number } }) {
  const fired = useRef(false);
  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      trackViewItem(item);
    }
  }, [item]);
  return null;
}

export function ViewCartTrack({ items, value }: { items: TrackItem[]; value: number }) {
  const fired = useRef(false);
  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      trackViewCart(items, value);
    }
  }, [items, value]);
  return null;
}

export function BeginCheckoutTrack({ items, value }: { items: TrackItem[]; value: number }) {
  const fired = useRef(false);
  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      trackBeginCheckout(items, value);
    }
  }, [items, value]);
  return null;
}

export function PurchaseTrack({ orderId, items, value }: { orderId: string; items: TrackItem[]; value: number }) {
  const fired = useRef(false);
  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      trackPurchase(orderId, items, value);
    }
  }, [orderId, items, value]);
  return null;
}
