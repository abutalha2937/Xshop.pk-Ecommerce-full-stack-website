import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { formatPKR } from "@/lib/utils";
import { OPEN_ORDER_STATUSES } from "@/lib/constants";
import {
  Package, Truck, CheckCircle2, Heart, Wallet, Star,
  MapPin, RotateCcw, Bell, LifeBuoy, ChevronRight, ShoppingBag, ShieldCheck,
} from "lucide-react";
import ProductCard, { type ProductCardData } from "@/components/products/ProductCard";

export const metadata = { title: "My Account" };

export default async function AccountOverviewPage() {
  const customer = await getCustomerSession(); // layout already guards — non-null here
  if (!customer) return null;

  const [orderStats, recentOrders, wishlistCount, addressCount, rmaCount, ticketCount] = await Promise.all([
    prisma.order.groupBy({
      by: ["status"],
      where: { customerId: customer.id },
      _count: true,
    }),
    prisma.order.findMany({
      where: { customerId: customer.id },
      include: { items: { take: 4 } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    prisma.wishlistItem.count({ where: { customerId: customer.id } }),
    prisma.address.count({ where: { customerId: customer.id } }),
    prisma.rmaRequest.count({ where: { customerId: customer.id } }),
    prisma.supportTicket.count({ where: { customerId: customer.id, status: { in: ["open", "in_progress", "waiting_customer"] } } }),
  ]);

  const count = (s: string) => orderStats.find((g) => g.status === s)?._count ?? 0;
  const totalOrders = orderStats.reduce((s, g) => s + g._count, 0);
  const activeOrders = orderStats.filter((g) => (OPEN_ORDER_STATUSES as readonly string[]).includes(g.status)).reduce((s, g) => s + g._count, 0);
  const delivered = count("delivered");

  // Profile completeness — name, email, phone-verified, dob, ≥1 address
  const checks = [!!customer.name, !!customer.email, !!customer.phoneVerifiedAt, !!customer.dob, addressCount > 0];
  const profilePct = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  const recommended = await prisma.product.findMany({
    where: { status: "published", stock: { gt: 0 } },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 2 }, brand: true, category: true },
    orderBy: { createdAt: "desc" },
    take: 4,
  });

  const firstName = customer.name.split(" ")[0];
  const stats = [
    { label: "Total Orders", value: totalOrders, icon: Package, href: "/account/orders" },
    { label: "Active Orders", value: activeOrders, icon: Truck, href: "/account/orders?status=active" },
    { label: "Delivered", value: delivered, icon: CheckCircle2, href: "/account/orders?status=delivered" },
    { label: "Wishlist", value: wishlistCount, icon: Heart, href: "/account/wishlist" },
    { label: "Wallet Balance", value: formatPKR(customer.storeCredit), icon: Wallet, href: "/account/wallet" },
    { label: "Loyalty Points", value: customer.loyaltyPoints, icon: Star, href: "/account/wallet" },
  ];
  const actions = [
    { label: "Track Order", href: "/track-order", icon: Truck },
    { label: "My Addresses", href: "/account/addresses", icon: MapPin },
    { label: "Request Return", href: "/account/returns", icon: RotateCcw },
    { label: "Notifications", href: "/account/notifications", icon: Bell },
    { label: "Support", href: "/account/support", icon: LifeBuoy },
    { label: "Security", href: "/account/security", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-red">Customer Portal</span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">Assalam-o-Alaikum, {firstName}</h1>
          <p className="text-xs text-gray-500 mt-0.5">Member since {customer.createdAt.toLocaleDateString("en-PK", { month: "long", year: "numeric" })}</p>
        </div>
        <Link href="/shop" className="px-5 py-2.5 bg-brand-red hover:bg-brand-graphite text-white text-xs font-extrabold rounded-xl transition inline-flex items-center gap-1.5">
          <ShoppingBag className="w-3.5 h-3.5" /> Continue Shopping
        </Link>
      </div>

      {/* Profile completion */}
      {profilePct < 100 && (
        <div className="bg-white border border-brand-border rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold mb-2">
            <span>Profile {profilePct}% complete</span>
            <Link href="/account/security" className="text-brand-red hover:underline">Complete it →</Link>
          </div>
          <div className="h-2 bg-brand-surface rounded-full overflow-hidden">
            <div className="h-full bg-brand-red rounded-full transition-all" style={{ width: `${profilePct}%` }} />
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="bg-white border border-brand-border rounded-2xl p-4 hover:border-brand-red transition group">
            <Icon className="w-5 h-5 text-brand-red mb-2" />
            <p className="font-display font-extrabold text-xl leading-none">{value}</p>
            <p className="text-[10px] font-bold uppercase text-gray-500 mt-1.5 group-hover:text-brand-red transition">{label}</p>
          </Link>
        ))}
      </div>

      {/* Recent orders */}
      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-extrabold">Recent Orders</h2>
          <Link href="/account/orders" className="text-xs font-bold text-brand-red hover:underline inline-flex items-center gap-0.5">View all <ChevronRight className="w-3.5 h-3.5" /></Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="text-center py-8">
            <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">Your orders will appear here once you make your first purchase.</p>
            <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((o) => (
              <Link key={o.id} href={`/account/orders/${o.id}`} className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-brand-surface/60 hover:bg-brand-surface transition">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm">{o.orderNumber}</span>
                    <StatusPill status={o.status} />
                  </div>
                  <p className="text-xs text-gray-600 mt-1 truncate">{o.items.map((i) => `${i.qty}× ${i.title}`).join(", ")}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-extrabold text-sm">{formatPKR(o.total)}</p>
                  <p className="text-[10px] text-gray-500">{o.createdAt.toLocaleDateString("en-PK")}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {actions.map(({ label, href, icon: Icon }) => (
          <Link key={label} href={href} className="flex flex-col items-center gap-2 p-4 bg-white border border-brand-border rounded-2xl hover:border-brand-red hover:text-brand-red transition text-center">
            <Icon className="w-5 h-5" />
            <span className="text-[11px] font-extrabold">{label}</span>
          </Link>
        ))}
      </div>

      {(rmaCount > 0 || ticketCount > 0) && (
        <div className="flex flex-wrap gap-3">
          {rmaCount > 0 && <Link href="/account/returns" className="px-4 py-2.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold rounded-xl">{rmaCount} return request{rmaCount > 1 ? "s" : ""} in progress →</Link>}
          {ticketCount > 0 && <Link href="/account/support" className="px-4 py-2.5 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-extrabold rounded-xl">{ticketCount} open support ticket{ticketCount > 1 ? "s" : ""} →</Link>}
        </div>
      )}

      {/* Recommended */}
      {recommended.length > 0 && (
        <div>
          <h2 className="font-display font-extrabold text-lg mb-4">Recommended For You</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {recommended.map((p) => <ProductCard key={p.id} product={p as ProductCardData} />)}
          </div>
        </div>
      )}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700",
    confirmed: "bg-blue-100 text-blue-700",
    processing: "bg-indigo-100 text-indigo-700",
    shipped: "bg-violet-100 text-violet-700",
    out_for_delivery: "bg-purple-100 text-purple-700",
    delivered: "bg-emerald-100 text-emerald-700",
    cancelled: "bg-red-100 text-red-700",
    returned: "bg-gray-200 text-gray-600",
    refunded: "bg-gray-200 text-gray-600",
    failed_delivery: "bg-red-100 text-red-700",
  };
  return <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold capitalize ${colors[status] ?? "bg-gray-100 text-gray-600"}`}>{status.replace(/_/g, " ")}</span>;
}
