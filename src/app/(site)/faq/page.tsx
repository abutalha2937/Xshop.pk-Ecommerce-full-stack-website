import { prisma } from "@/lib/db";

export const metadata = { title: "Frequently Asked Questions" };

export default async function FaqPage() {
  const faqs = await prisma.faq.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-display font-extrabold text-3xl mb-8 text-center">Frequently Asked Questions</h1>
      <div className="space-y-3">
        {faqs.map((f) => (
          <details key={f.id} className="group bg-brand-surface border border-brand-border rounded-2xl px-5 py-4 open:bg-white">
            <summary className="font-extrabold text-sm cursor-pointer list-none flex items-center justify-between">
              {f.question}
              <span className="text-brand-red text-lg leading-none group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="text-sm text-gray-600 mt-3 leading-relaxed">{f.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
