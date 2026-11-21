import { Suspense } from "react";
import { getSettings } from "@/lib/settings";
import SupportTabs from "@/components/support/SupportTabs";
import RmaForm from "@/components/support/RmaForm";
import ContactForm from "@/components/support/ContactForm";
import Link from "next/link";

export const metadata = { title: "Support & Warranty" };

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const settings = await getSettings();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center mb-8">
        <span className="px-3 py-1 rounded-full bg-brand-red/10 text-brand-red text-xs font-extrabold uppercase">Customer Support</span>
        <h1 className="font-display font-extrabold text-2xl sm:text-4xl mt-2">How Can We Help?</h1>
      </div>

      <SupportTabs active={tab === "contact" ? "contact" : "rma"} />

      <div className="mt-8">
        {tab === "contact" ? <ContactForm /> : <RmaForm />}
      </div>

      <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <Link href="/track-order" className="p-5 rounded-2xl bg-brand-surface border border-brand-border hover:border-brand-graphite transition">
          <p className="font-extrabold text-sm">Track Order</p>
          <p className="text-xs text-gray-500 mt-1">Live parcel status</p>
        </Link>
        <a href={`https://wa.me/${settings.whatsappNumber ?? "923008492000"}`} target="_blank" rel="noopener noreferrer" className="p-5 rounded-2xl bg-brand-surface border border-brand-border hover:border-[#25D366] transition">
          <p className="font-extrabold text-sm text-[#1EBE5D]">WhatsApp Desk</p>
          <p className="text-xs text-gray-500 mt-1">{settings.supportPhone ?? "+92 300-8492000"}</p>
        </a>
        <Link href="/policies/returns" className="p-5 rounded-2xl bg-brand-surface border border-brand-border hover:border-brand-graphite transition">
          <p className="font-extrabold text-sm">Warranty Policy</p>
          <p className="text-xs text-gray-500 mt-1">7-day easy replacement</p>
        </Link>
      </div>
    </div>
  );
}
