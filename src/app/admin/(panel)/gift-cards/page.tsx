import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR } from "@/lib/utils";
import Link from "next/link";
import { GiftCardForm, GiftCardRow } from "@/components/admin/GiftCardManager";

export const metadata = { title: "Gift Cards" };

export default async function AdminGiftCardsPage() {
  await requireAdmin("finance");
  const cards = await prisma.giftCard.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      customer: { select: { name: true, phone: true } },
      transactions: { orderBy: { createdAt: "desc" }, take: 3 },
      _count: { select: { transactions: true } },
    },
  });

  const totalOutstanding = cards.filter((c) => !c.disabledAt).reduce((s, c) => s + c.balance, 0);
  const totalIssued = cards.reduce((s, c) => s + c.initialValue, 0);
  const totalRedeemed = totalIssued - cards.reduce((s, c) => s + c.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Gift Cards &amp; Store Credit</h1>
          <p className="text-sm text-gray-500">Issued {formatPKR(totalIssued)} · Redeemed {formatPKR(totalRedeemed)} · Outstanding liability {formatPKR(totalOutstanding)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-brand-border rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border">
                  <th className="p-3">Code</th><th className="p-3">Balance</th><th className="p-3">Initial</th>
                  <th className="p-3">Customer</th><th className="p-3">Expires</th><th className="p-3">Status</th><th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {cards.map((c) => <GiftCardRow key={c.id} card={c} />)}
                {cards.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">No gift cards yet — issue one on the right, or use refund-to-credit from an order</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div className="bg-white border border-brand-border rounded-3xl p-5 h-fit">
          <h2 className="font-display font-extrabold text-sm mb-4">Issue gift card</h2>
          <GiftCardForm />
        </div>
      </div>
    </div>
  );
}
