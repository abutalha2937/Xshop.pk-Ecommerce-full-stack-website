"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Search, User, Heart, ShoppingBag, Menu, X, MapPin, ChevronRight,
} from "lucide-react";
import { cn, formatPKR } from "@/lib/utils";
import { useCartStore } from "@/store/cart";

export type MenuNode = {
  id: string;
  label: string;
  url: string;
  children?: MenuNode[];
};

export type SearchHit = {
  id: string;
  slug: string;
  title: string;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  category: string | null;
};

export default function SiteHeader({
  announcement,
  menu,
  cartCount,
  cartTotal,
  wishlistCount,
  accountLabel,
  whatsappNumber,
  logo,
  storeTagline,
}: {
  announcement: string;
  menu: MenuNode[];
  cartCount: number;
  cartTotal: number;
  wishlistCount: number;
  accountLabel: string;
  whatsappNumber: string;
  logo?: string;
  storeTagline?: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [showHits, setShowHits] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastScrollY = useRef(0);
  const router = useRouter();
  const pathname = usePathname();
  const storeCount = useCartStore((s) => s.count);
  const dockHidden = useCartStore((s) => s.dockHidden);
  const storeTotal = useCartStore((s) => s.total);
  const storeWishlist = useCartStore((s) => s.wishlistCount);
  const setCartOpen = useCartStore((s) => s.setCartOpen);
  const liveCartCount = storeCount || cartCount;
  const liveCartTotal = storeTotal || cartTotal;
  const liveWishlist = storeWishlist || wishlistCount;
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  // Hide on scroll down, reveal on scroll up, glass effect when scrolled
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      if (y > lastScrollY.current && y > 140) setHidden(true);
      else if (y < lastScrollY.current || y <= 140) setHidden(false);
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    if (!query.trim()) return;
    debounce.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setHits(data.products ?? []);
        setShowHits(true);
      } catch {
        setHits([]);
      }
    }, 200);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query]);

  const goSearch = (q?: string) => {
    const term = (q ?? query).trim();
    setShowHits(false);
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/shop");
  };

  return (
    <>
      {/* Announcement bar — toggled via Admin → Settings → Announcement Bar */}
      {announcement && (
      <div className="bg-brand-graphite text-white text-[11px] sm:text-xs py-2 px-3 sm:px-4 border-b border-white/10">
        <div className="max-w-[1920px] mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 mx-auto md:mx-0 truncate">
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-brand-red text-white font-extrabold text-[10px] uppercase tracking-wider shrink-0">
              COD
            </span>
            <span className="font-medium text-gray-100 truncate">{announcement}</span>
          </div>
          <div className="hidden md:flex items-center gap-4 text-xs text-gray-300 shrink-0">
            <Link href="/track-order" className="hover:text-white flex items-center gap-1.5 transition font-medium">
              <MapPin className="w-3.5 h-3.5 text-brand-red" /> Track Order
            </Link>
            <span className="text-white/20">|</span>
            <Link href="/corporate" className="hover:text-white transition font-medium">Corporate Orders</Link>
          </div>
        </div>
      </div>
      )}

      {/* Sticky header — hides on scroll down, liquid glass when scrolled */}
      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-all duration-300 ease-out will-change-transform",
          hidden ? "-translate-y-full shadow-none" : "translate-y-0",
          scrolled
            ? "bg-white/70 backdrop-blur-xl border-white/40 shadow-[0_8px_32px_rgba(32,33,36,0.08)] supports-[backdrop-filter]:bg-white/60"
            : "bg-white border-brand-border"
        )}
      >
        <div className="max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-13 sm:h-14 lg:h-16 gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2 rounded-xl text-brand-graphite hover:bg-brand-muted border border-brand-border transition"
              >
                <Menu className="w-5 h-5" />
              </button>
              <a href="/" className="flex items-center gap-2.5 group shrink-0">
                {logo ? (
                  // Custom store logo from Admin → Settings → Store & branding
                  <img src={logo} alt="Store logo" className="h-12 sm:h-13 lg:h-14 w-auto max-w-[320px] object-contain group-hover:scale-105 transition-transform" />
                ) : (
                  <>
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-brand-graphite flex items-center justify-center relative overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
                      <div className="absolute inset-0 bg-brand-red" style={{ clipPath: "polygon(0 0, 100% 100%, 0 100%)" }} />
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight leading-none">
                        XSHOP<span className="text-brand-red">.PK</span>
                      </span>
                      <span className="text-[9px] font-semibold tracking-widest text-gray-500 uppercase hidden sm:block">{storeTagline ?? "Smart Tech & Gear"}</span>
                    </div>
                  </>
                )}
              </a>
            </div>

            {/* Desktop search */}
            <div className="hidden md:block flex-1 max-w-2xl relative min-w-0">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => hits.length && setShowHits(true)}
                  onKeyDown={(e) => { if (e.key === "Enter") goSearch(); if (e.key === "Escape") setShowHits(false); }}
                  placeholder="Search MagSafe stands, ANC earbuds, powerbanks, 65W GaN... (Esc)"
                  className="w-full pl-10 pr-20 py-2 bg-brand-surface border border-brand-border rounded-full text-[13px] focus:outline-none focus:bg-white focus:border-brand-graphite focus:ring-2 focus:ring-brand-graphite/10 transition"
                />
                <button
                  onClick={() => goSearch()}
                  className="absolute right-1 px-3.5 py-1 bg-brand-graphite hover:bg-brand-red text-white text-[11px] font-bold rounded-full transition"
                >
                  Search
                </button>
              </div>
              {showHits && query.trim() !== "" && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-brand-border rounded-2xl shadow-2xl overflow-hidden z-50">
                  {hits.length === 0 ? (
                    <p className="p-4 text-sm text-gray-500">No products found for “{query}”</p>
                  ) : (
                    hits.slice(0, 6).map((h) => (
                      <Link
                        key={h.id}
                        href={`/product/${h.slug}`}
                        onClick={() => setShowHits(false)}
                        className="flex items-center gap-3 p-3 hover:bg-brand-surface transition"
                      >
                        {h.image && (
                          <Image src={h.image} alt={h.title} width={48} height={48} className="w-12 h-12 rounded-lg object-cover bg-white border border-brand-border" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-brand-graphite truncate">{h.title}</p>
                          <p className="text-xs text-gray-500">{h.category}</p>
                        </div>
                        <span className="text-sm font-extrabold text-brand-red shrink-0">{formatPKR(h.price)}</span>
                      </Link>
                    ))
                  )}
                  <button
                    onClick={() => goSearch()}
                    className="w-full py-2.5 text-xs font-extrabold text-brand-graphite hover:bg-brand-muted border-t border-brand-border"
                  >
                    View all results →
                  </button>
                </div>
              )}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button onClick={() => setSearchOpen(true)} aria-label="Search" className="md:hidden p-2 rounded-xl hover:bg-brand-muted transition">
                <Search className="w-5 h-5" />
              </button>
              <Link href="/account" title="Customer Account" className="hidden sm:flex p-2 rounded-xl hover:bg-brand-muted transition items-center gap-1.5">
                <User className="w-5 h-5" />
                <span className="hidden xl:inline text-xs font-bold">{accountLabel}</span>
              </Link>
              <Link href="/wishlist" aria-label="Wishlist" className="hidden sm:flex p-2 rounded-xl hover:bg-brand-muted transition relative">
                <Heart className="w-5 h-5" />
                {liveWishlist > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-brand-graphite text-white text-[10px] font-bold flex items-center justify-center">
                    {liveWishlist}
                  </span>
                )}
              </Link>
              <button onClick={() => setCartOpen(true)} className="flex items-center gap-2 bg-brand-graphite hover:bg-brand-red text-white px-2.5 sm:px-3.5 py-2 rounded-xl transition shadow-sm group">
                <div className="relative">
                  <ShoppingBag className="w-5 h-5" />
                  <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-red group-hover:bg-brand-graphite text-white text-[10px] font-extrabold flex items-center justify-center transition">
                    {liveCartCount}
                  </span>
                </div>
                <div className="hidden sm:flex flex-col text-left leading-tight">
                  <span className="text-[10px] text-gray-300 font-medium">My Cart</span>
                  <span className="text-xs font-bold">{formatPKR(liveCartTotal)}</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Desktop nav — modern centered underline style */}
        <nav className={cn("hidden lg:block border-t transition-colors duration-300", scrolled ? "border-white/30 bg-white/30" : "border-brand-border bg-white/60")}>
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center gap-4 xl:gap-7 h-10 overflow-x-auto no-scrollbar">
              {menu.map((item) => {
                const active = pathname === item.url || (item.url.startsWith("/shop") && pathname === "/shop");
                return (
                  <Link
                    key={item.id}
                    href={item.url}
                    className={cn(
                      "group relative py-1 text-xs font-bold whitespace-nowrap shrink-0 tracking-[0.01em] transition-colors duration-200",
                      "after:absolute after:left-1/2 after:-translate-x-1/2 after:-bottom-0.5 after:h-[2.5px] after:rounded-full after:bg-brand-red after:transition-all after:duration-300",
                      active
                        ? "text-brand-red after:w-full"
                        : "text-brand-graphite/75 hover:text-brand-graphite after:w-0 group-hover:after:w-full"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile menu drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-brand-graphite/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="absolute top-0 left-0 bottom-0 w-[340px] max-w-[90vw] bg-white shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between bg-brand-graphite text-white">
              <a href="/" className="font-display font-extrabold text-lg tracking-tight flex items-center gap-2">
                {logo ? <img src={logo} alt="Store logo" className="h-9 w-auto max-w-[160px] object-contain bg-white rounded-lg px-2 py-1" /> : <>XSHOP<span className="text-brand-red">.PK</span></>}
                <span className="text-xs font-medium text-gray-300 ml-1">Collections</span>
              </a>
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-xl bg-white/10 hover:bg-brand-red text-white transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
              {menu.map((item) => (
                <Link
                  key={item.id}
                  href={item.url}
                  className="flex items-center justify-between px-3.5 py-3 rounded-xl font-bold text-sm hover:bg-brand-surface"
                >
                  {item.label}
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </Link>
              ))}
              <div className="pt-4 mt-4 border-t border-brand-border space-y-1">
                {[
                  ["Track Live Order", "/track-order"],
                  ["Corporate & Bulk Orders", "/corporate"],
                  ["Customer Account & Wishlist", "/account"],
                  ["7-Day Warranty & RMA", "/support"],
                ].map(([label, url]) => (
                  <Link key={url} href={url} className="block px-3.5 py-2.5 rounded-xl font-bold text-sm hover:bg-brand-surface">
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile search modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-brand-graphite/60" onClick={() => setSearchOpen(false)} />
          <div className="absolute inset-x-4 top-4 bg-white rounded-2xl shadow-2xl border border-brand-border p-4">
            <div className="flex items-center gap-2">
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && goSearch()}
                placeholder="Search XSHOP.PK products..."
                className="flex-1 px-4 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-graphite"
              />
              <button onClick={() => setSearchOpen(false)} className="px-3 py-2.5 bg-brand-graphite text-white text-xs font-bold rounded-xl">Done</button>
            </div>
            {query.trim() !== "" && hits.length > 0 && (
              <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-brand-border">
                {hits.slice(0, 8).map((h) => (
                  <Link key={h.id} href={`/product/${h.slug}`} onClick={() => setSearchOpen(false)} className="flex items-center gap-3 py-2.5">
                    {h.image && (
                      <Image src={h.image} alt={h.title} width={40} height={40} className="w-10 h-10 rounded-lg object-cover bg-white border border-brand-border" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate">{h.title}</p>
                      <p className="text-xs text-brand-red font-extrabold">{formatPKR(h.price)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WhatsApp float */}
      <a
        href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Assalam-o-Alaikum XSHOP.PK! I want to place an order / inquire about a product.")}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className={`fixed ${dockHidden ? "bottom-28" : "bottom-20"} lg:bottom-6 right-4 z-40 flex items-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full shadow-xl transition-all hover:scale-105`}
      >
        <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24"><path d="M20.52 3.48A11.86 11.86 0 0012.07 0C5.49 0 .14 5.35.14 11.93c0 2.1.55 4.15 1.59 5.96L0 24l6.28-1.65a11.88 11.88 0 005.79 1.48h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.49-8.42zM12.08 21.8h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.85 9.85 0 01-1.51-5.25c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 012.89 6.99c0 5.45-4.44 9.86-9.89 9.86zm5.43-7.39c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z"/></svg>
        <span className="hidden sm:inline text-xs font-extrabold tracking-tight">Chat on WhatsApp</span>
      </a>

    </>
  );
}
