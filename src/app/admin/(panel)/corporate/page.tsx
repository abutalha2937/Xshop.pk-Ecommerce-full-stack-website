import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import CorporateModerate from "@/components/admin/CorporateModerate";
import RmaWorkflow from "@/components/admin/RmaWorkflow";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Corporate & RMA" };

export default async function AdminCorporatePage() {
  await requireAdmin("corporate");
  const [quotes, rmas] = await Promise.all([
    prisma.corporateQuote.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.rmaRequest.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="font-display font-extrabold text-2xl">Corporate Orders &amp; RMA</h1>

      <section className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Corporate / Bulk Quotes ({quotes.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
              <tr><th className="py-3 px-4">Company</th><th className="py-3 px-4">Contact</th><th className="py-3 px-4">Qty</th><th className="py-3 px-4">Budget</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {quotes.map((q) => (
                <tr key={q.id} className="hover:bg-brand-surface/50">
                  <td className="py-3 px-4 font-extrabold">{q.company}<p className="text-[10px] text-gray-400 font-normal">{q.interest ?? q.message?.slice(0, 60)}</p></td>
                  <td className="py-3 px-4">{q.contact}<br /><span className="text-gray-400">{q.email} / {q.phone}</span></td>
                  <td className="py-3 px-4 font-bold">{q.qty}</td>
                  <td className="py-3 px-4">—</td>
                  <td className="py-3 px-4"><CorporateModerate kind="quote" id={q.id} status={q.status} /></td>
                  <td className="py-3 px-4 text-gray-400">{q.createdAt.toLocaleDateString("en-PK")}</td>
                </tr>
              ))}
              {quotes.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-gray-400">No corporate requests</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold p-5 border-b border-brand-border">RMA / Returns ({rmas.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
              <tr><th className="py-3 px-4">Order #</th><th className="py-3 px-4">Reason</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Date</th></tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {rmas.map((r) => (
                <tr key={r.id} className="hover:bg-brand-surface/50">
                  <td className="py-3 px-4 font-extrabold">{r.orderNumber ?? r.rmaNumber}<p className="text-[10px] text-gray-400 font-normal">{r.name} • {r.phone}</p></td>
                  <td className="py-3 px-4 text-gray-600">{r.product ? `${r.product} — ` : ""}{r.reason?.slice(0, 60)}</td>
                  <td className="py-3 px-4"><RmaWorkflow rma={{ id: r.id, status: r.status, qty: r.qty, condition: r.condition, productId: r.productId, orderId: r.orderId }} /></td>
                  <td className="py-3 px-4 text-gray-400">{r.createdAt.toLocaleDateString("en-PK")}</td>
                </tr>
              ))}
              {rmas.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-gray-400">No RMA requests</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
