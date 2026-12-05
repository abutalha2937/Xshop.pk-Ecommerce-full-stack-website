"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Menu, X, Store, LogOut } from "lucide-react";
import AdminNavAccordion from "./AdminNavAccordion";

export default function AdminMobileNav({
  adminName,
  logoutAction,
  role,
  extraPerms,
}: {
  adminName: string;
  logoutAction: () => Promise<void>;
  role: string;
  extraPerms: string[] | null;
}) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hide the top bar while scrolling (either direction); return shortly after scroll stops.
  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY.current) > 8) {
        setHidden(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setHidden(false), 900);
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <>
      <div
        className={`md:hidden fixed top-0 inset-x-0 z-40 bg-brand-graphite text-white px-4 py-3 flex items-center justify-between transition-transform duration-300 ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="p-1.5 rounded-lg hover:bg-white/10 transition"
        >
          <Menu className="w-5 h-5" />
        </button>
        <Link href="/admin" className="font-display font-extrabold">
          XSHOP<span className="text-brand-red">.PK</span>
        </Link>
      </div>

      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-brand-graphite text-white flex flex-col shadow-2xl animate-fadeup">
            <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-2">
              <div>
                <Link href="/admin" onClick={() => setOpen(false)} className="font-display font-extrabold text-lg tracking-tight">
                  XSHOP<span className="text-brand-red">.PK</span>
                </Link>
                <p className="text-[10px] text-gray-400 mt-0.5 uppercase tracking-wider">Admin Console</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              <AdminNavAccordion role={role} extraPerms={extraPerms} onNavigate={() => setOpen(false)} />
            </nav>
            <div className="p-3 border-t border-white/10 space-y-1">
              <Link href="/" className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-300 hover:bg-white/10 hover:text-white transition">
                <Store className="w-4 h-4" /> View Storefront
              </Link>
              <form action={logoutAction}>
                <button className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-300 hover:bg-brand-red hover:text-white transition">
                  <LogOut className="w-4 h-4" /> Sign Out ({adminName})
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
