import { Building2 } from "lucide-react";
import CorporateForm from "@/components/support/CorporateForm";

export const metadata = { title: "Corporate & Bulk Orders" };

export default function CorporatePage() {
  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <span className="px-3 py-1 rounded-full bg-brand-red text-white text-[10px] font-extrabold uppercase inline-flex items-center gap-1.5">
            <Building2 className="w-3 h-3" /> B2B &amp; Corporate Gifting
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl">Corporate &amp; Bulk Orders</h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Equip your software house, bank, or executive team with custom laser-engraved MagSafe stands, 65W GaN chargers, and 30,000mAh powerbanks.
          </p>
          <div className="p-5 rounded-2xl bg-brand-surface border border-brand-border space-y-2 text-xs">
            <p>✓ <strong>Tiered Wholesale Discounts</strong> (Up to 35% off on 15+ units)</p>
            <p>✓ <strong>Custom Company Logo Engraving</strong> on Aluminum &amp; Powerbanks</p>
            <p>✓ <strong>Official NTN / GST Tax Invoices</strong> &amp; Nationwide Multi-Address Dispatch</p>
          </div>
        </div>
        <CorporateForm />
      </div>
    </div>
  );
}
