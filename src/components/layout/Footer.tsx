import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import NewsletterForm from "./NewsletterForm";

export default async function Footer() {
  const settings = await getSettings();
  const [shopLinks, supportLinks] = await Promise.all([
    prisma.menuItem.findMany({
      where: { location: "footer-shop", isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.menuItem.findMany({
      where: { location: "footer-support", isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return (
    <footer className="bg-brand-graphite text-white border-t border-white/10 mt-14">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              {settings.storeLogo?.trim() ? (
                <img src={settings.storeLogo} alt={settings.storeName ?? "Store logo"} className="h-12 w-auto max-w-[220px] object-contain bg-white rounded-xl px-3 py-1.5" />
              ) : (
                <>
                  <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-brand-red" style={{ clipPath: "polygon(0 0, 100% 100%, 0 100%)" }} />
                    <svg className="w-5 h-5 text-brand-graphite relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </div>
                  <span className="font-display font-extrabold text-2xl tracking-tight">
                    XSHOP<span className="text-brand-red">.PK</span>
                  </span>
                </>
              )}
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed">
              Pakistan&apos;s premier D2C destination for MagSafe mobile stands, ANC earbuds, high-capacity powerbanks, GaN chargers, neckbands, and tactical utility gear.
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded bg-brand-red text-[11px] font-extrabold text-white">Cash on Delivery</span>
              <span className="px-2.5 py-1 rounded bg-white/10 text-[11px] font-semibold text-gray-200">Raast QR</span>
              <span className="px-2.5 py-1 rounded bg-white/10 text-[11px] font-semibold text-gray-200">JazzCash</span>
              <span className="px-2.5 py-1 rounded bg-white/10 text-[11px] font-semibold text-gray-200">EasyPaisa</span>
              <span className="px-2.5 py-1 rounded bg-white/10 text-[11px] font-semibold text-gray-200">PayFast</span>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-300">Shop Collections</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              {shopLinks.map((l) => (
                <li key={l.id}><Link href={l.url} className="hover:text-white transition">{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-300">Support</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              {supportLinks.map((l) => (
                <li key={l.id}><Link href={l.url} className="hover:text-white transition">{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-300">Contact &amp; Dispatch</h4>
            <ul className="space-y-2 text-xs text-gray-300 leading-relaxed">
              <li><strong>WhatsApp Desk:</strong> {settings.supportPhone ?? "+92 300-8492000"}</li>
              <li><strong>Support Hours:</strong> Mon–Sat, 11:00 AM – 8:00 PM PKT</li>
              <li><strong>Bahawalpur Hub:</strong> {settings.address ?? "Commercial Area, Model Town A, Bahawalpur"}</li>
            </ul>
            <NewsletterForm />
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p>© {new Date().getFullYear()} {settings.storeName ?? "XSHOP.PK"} — Nationwide Pakistani Tech &amp; Lifestyle D2C Store. All Rights Reserved.</p>
          <p>PostEx • Trax • Leopards • TCS Express Delivery</p>
        </div>
      </div>
    </footer>
  );
}
