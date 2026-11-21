"use client";

import Link from "next/link";

export default function SupportTabs({ active }: { active: string }) {
  const tabs = [
    { id: "rma", label: "7-Day Warranty & RMA", href: "/support?tab=rma" },
    { id: "contact", label: "Contact Us", href: "/support?tab=contact" },
    { id: "faq", label: "FAQs", href: "/faq" },
  ];
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 justify-center">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap ${active === t.id ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
