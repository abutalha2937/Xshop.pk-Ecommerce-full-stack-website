"use client";

import { useEffect } from "react";
import { trackRecentlyViewedAction } from "@/features/account/actions";

export default function RecentlyViewedTracker({ productId }: { productId: string }) {
  useEffect(() => {
    trackRecentlyViewedAction(productId).catch(() => {});
  }, [productId]);
  return null;
}
