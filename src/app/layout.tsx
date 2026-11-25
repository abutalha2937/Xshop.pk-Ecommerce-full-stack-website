import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { prisma } from "@/lib/db";
import { getCartWithProducts } from "@/lib/cart";
import { getCustomerSession, getSessionToken } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import SiteHeader from "@/components/layout/SiteHeader";
import Footer from "@/components/layout/Footer";
import MobileDock from "@/components/layout/MobileDock";
import CartBadgeSync from "@/components/layout/CartBadgeSync";
import CartDrawerHost from "@/components/cart/CartDrawerHost";
import TrackingScripts from "@/components/analytics/TrackingScripts";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: {
      default: "XSHOP.PK | Pakistan's Premier Mobile Stands, Audio & Smart Tech Store",
      template: "%s | XSHOP.PK",
    },
    description:
      "XSHOP.PK — Pakistan's D2C store for MagSafe stands, ANC earbuds, powerbanks, GaN chargers and more. Cash on Delivery nationwide.",
    verification: {
      google: s.googleSiteVerification?.trim() || undefined,
      other: s.bingSiteVerification?.trim()
        ? { "msvalidate.01": s.bingSiteVerification.trim() }
        : undefined,
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [settings, menuItems, customer, { items }, wishlistCount] = await Promise.all([
    getSettings(),
    prisma.menuItem.findMany({
      where: { location: "header", isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    getCustomerSession(),
    getCartWithProducts(),
    getSessionToken("wishlist").then(async (token) => {
      const cust = await getCustomerSession();
      if (!cust && !token) return 0;
      return prisma.wishlistItem.count({
        where: cust ? { customerId: cust.id } : { sessionToken: token },
      });
    }),
  ]);

  const cartCount = items.reduce((s, i) => s + i.qty, 0);
  const cartTotal = items.reduce((s, i) => s + i.qty * (i.variant?.price ?? i.product.price), 0);

  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-brand-graphite pb-24 lg:pb-0">
        <TrackingScripts />
        <CartBadgeSync count={cartCount} total={cartTotal} wishlistCount={wishlistCount} />
        <SiteHeader
          announcement={settings.announcementText ?? "Nationwide Cash on Delivery Across Pakistan • Free Shipping Over Rs. 3,000"}
          menu={menuItems.map((m) => ({ id: m.id, label: m.label, url: m.url }))}
          cartCount={cartCount}
          cartTotal={cartTotal}
          wishlistCount={wishlistCount}
          accountLabel={customer ? customer.name.split(" ")[0] : "Account"}
          whatsappNumber={settings.whatsappNumber ?? "923008492000"}
        />
        <main className="flex-1 min-h-[70vh]">{children}</main>
        <Footer />
        <MobileDock cartCount={cartCount} />
        <CartDrawerHost freeShippingThreshold={Number(settings.freeShippingThreshold ?? 3000)} />
      </body>
    </html>
  );
}
