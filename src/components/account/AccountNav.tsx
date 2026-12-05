"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, MapPin, Heart, RotateCcw, Wallet,
  Star, Bell, LifeBuoy, ShieldCheck, LogOut, History,
} from "lucide-react";
import { logoutAction } from "@/features/auth/actions";

const ITEMS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/returns", label: "Returns", icon: RotateCcw },
  { href: "/account/wallet", label: "Wallet", icon: Wallet },
  { href: "/account/reviews", label: "My Reviews", icon: Star },
  { href: "/account/notifications", label: "Notifications", icon: Bell, badge: true },
  { href: "/account/history", label: "Recently Viewed", icon: History },
  { href: "/account/support", label: "Support", icon: LifeBuoy },
  { href: "/account/security", label: "Security & Settings", icon: ShieldCheck },
];

export default function AccountNav({ unread, customerName }: { unread: number; customerName: string }) {
  const pathname = usePathname();
  const active = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  const itemCls = (on: boolean) =>
    `flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-extrabold transition whitespace-nowrap ${
      on ? "bg-brand-graphite text-white" : "text-brand-graphite/70 hover:bg-brand-surface hover:text-brand-graphite"
    }`;

  return (
    <>
      {/* Mobile — horizontal pills */}
      <nav className="lg:hidden flex gap-2 overflow-x-auto pb-3 mb-6 -mx-4 px-4 no-scrollbar">
        {ITEMS.map(({ href, label, icon: Icon, exact, badge }) => (
          <Link key={href} href={href} className={itemCls(active(href, exact)) + " shrink-0 relative"}>
            <Icon className="w-3.5 h-3.5" /> {label}
            {badge && unread > 0 && <span className="w-4 h-4 rounded-full bg-brand-red text-white text-[9px] font-extrabold flex items-center justify-center">{unread > 9 ? "9+" : unread}</span>}
          </Link>
        ))}
        <form action={logoutAction} className="shrink-0">
          <button className={itemCls(false)}>
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </form>
      </nav>

      {/* Desktop — sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 bg-white border border-brand-border rounded-3xl p-4">
          <div className="px-3 py-3 border-b border-brand-border mb-2">
            <p className="font-display font-extrabold text-sm truncate">{customerName}</p>
            <p className="text-[10px] font-bold uppercase text-brand-red mt-0.5">Customer Account</p>
          </div>
          <nav className="space-y-0.5">
            {ITEMS.map(({ href, label, icon: Icon, exact, badge }) => (
              <Link key={href} href={href} className={itemCls(active(href, exact)) + " relative"}>
                <Icon className="w-4 h-4 shrink-0" /> <span className="truncate">{label}</span>
                {badge && unread > 0 && (
                  <span className="ml-auto w-5 h-5 rounded-full bg-brand-red text-white text-[9px] font-extrabold flex items-center justify-center">{unread > 9 ? "9+" : unread}</span>
                )}
              </Link>
            ))}
            <form action={logoutAction} className="pt-2 border-t border-brand-border mt-2">
              <button className={itemCls(false) + " w-full text-left"}>
                <LogOut className="w-4 h-4 shrink-0" /> Sign Out
              </button>
            </form>
          </nav>
        </div>
      </aside>
    </>
  );
}
