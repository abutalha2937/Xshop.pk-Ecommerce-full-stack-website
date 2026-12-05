"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Home, ShoppingBag, LayoutGrid, Sparkles } from "lucide-react";
import { useCartStore } from "@/store/cart";
import clsx from "clsx";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "All Products", icon: ShoppingBag, badge: "SALE" },
  { href: "/categories", label: "Collection", icon: LayoutGrid },
  { href: "/shop?sort=newest", label: "New Arrivals", icon: Sparkles },
] as const;

const labelCls = (compact: boolean) =>
  clsx(
    "text-[8px] min-[380px]:text-[9px] font-extrabold uppercase tracking-[0.08em] whitespace-nowrap overflow-hidden transition-all duration-300",
    compact ? "max-h-0 opacity-0" : "max-h-4 opacity-100",
  );

function DockItems({ compact }: { compact: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isActive = (href: string) => {
    const [path, query] = href.split("?");
    if (pathname !== path) return false;
    if (!query) return path === "/shop" ? searchParams.get("sort") !== "newest" : true;
    const params = new URLSearchParams(query);
    return [...params].every(([k, v]) => searchParams.get(k) === v);
  };

  return (
    <>
      {ITEMS.map(({ href, label, icon: Icon, ...rest }) => {
        const badge = "badge" in rest ? rest.badge : undefined;
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            className={clsx(
              "relative flex flex-col items-center justify-center transition-all duration-300",
              compact ? "gap-0 py-2" : "gap-1 py-2.5 sm:py-3",
              active ? "text-white" : "text-white/55 hover:text-white/90",
            )}
          >
            <span className="relative">
              <Icon className="w-5 h-5 sm:w-[22px] sm:h-[22px]" strokeWidth={active ? 2.4 : 1.9} />
              {badge && (
                <span className="absolute -top-2.5 left-1/2 translate-x-0.5 px-1.5 py-px rounded-full bg-brand-red text-white text-[7px] font-extrabold tracking-wider shadow-[0_2px_8px_rgba(227,30,36,0.6)]">
                  {badge}
                </span>
              )}
            </span>
            <span className={labelCls(compact)}>{label}</span>
            <span
              className={clsx(
                "absolute bottom-0.5 w-1 h-1 rounded-full bg-brand-red transition-opacity",
                active ? "opacity-100" : "opacity-0",
              )}
            />
          </Link>
        );
      })}
    </>
  );
}

export default function MobileDock() {
  const dockHidden = useCartStore((s) => s.dockHidden);
  const [compact, setCompact] = useState(false);
  const suppressUntil = useRef(0);

  // Compact (icon-only) while scrolling; expand again shortly after scroll stops.
  // suppressUntil prevents re-compacting while a tap is in progress — otherwise
  // the pill shrinks mid-gesture and the click misses the link.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 8) return;
      lastY = y;
      if (Date.now() < suppressUntil.current) return;
      setCompact(true);
      clearTimeout(timer);
      timer = setTimeout(() => setCompact(false), 1200);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, []);

  return (
    <nav
      onPointerDown={() => { suppressUntil.current = Date.now() + 800; }}
      onClick={() => setCompact(false)}
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pointer-events-none"
    >
      <div
        className={clsx(
          "pointer-events-auto relative mx-auto max-w-md overflow-hidden rounded-[26px] border border-white/15 bg-brand-graphite/75 shadow-[0_16px_48px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300",
          dockHidden && "translate-y-[140%] opacity-0",
        )}
      >
        {/* Liquid glass sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.14] via-white/[0.05] to-transparent" />
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
        {/* Theme glow */}
        <div className="pointer-events-none absolute -bottom-10 left-1/2 h-20 w-3/4 -translate-x-1/2 rounded-full bg-brand-red/25 blur-2xl" />

        <div className="relative grid grid-cols-4 px-1">
          <Suspense
            fallback={ITEMS.map(({ href, label, icon: Icon, ...rest }) => (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "relative flex flex-col items-center justify-center transition-all duration-300 text-white/55",
                  compact ? "gap-0 py-2" : "gap-1 py-2.5 sm:py-3",
                )}
              >
                <span className="relative">
                  <Icon className="w-5 h-5 sm:w-[22px] sm:h-[22px]" strokeWidth={1.9} />
                  {"badge" in rest && (
                    <span className="absolute -top-2.5 left-1/2 translate-x-0.5 px-1.5 py-px rounded-full bg-brand-red text-white text-[7px] font-extrabold tracking-wider">
                      {rest.badge}
                    </span>
                  )}
                </span>
                <span className={labelCls(compact)}>{label}</span>
              </Link>
            ))}
          >
            <DockItems compact={compact} />
          </Suspense>
        </div>
      </div>
    </nav>
  );
}
