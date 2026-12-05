import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";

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
  const storeName = s.storeName?.trim() || "XSHOP.PK";
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://xshop.pk"),
    title: {
      default: `${storeName} | Pakistan's Premier Mobile Stands, Audio & Smart Tech Store`,
      template: `%s | ${storeName}`,
    },
    description:
      s.storeDescription?.trim() ||
      "XSHOP.PK — Pakistan's D2C store for MagSafe stands, ANC earbuds, powerbanks, GaN chargers and more. Cash on Delivery nationwide.",
    // Single icon link — custom upload wins, /favicon.ico (public/) is the default.
    icons: [{ rel: "icon", url: s.storeFavicon?.trim() || "/favicon.ico" }],
    verification: {
      google: s.googleSiteVerification?.trim() || undefined,
      other: s.bingSiteVerification?.trim()
        ? { "msvalidate.01": s.bingSiteVerification.trim() }
        : undefined,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-brand-graphite">{children}</body>
    </html>
  );
}
