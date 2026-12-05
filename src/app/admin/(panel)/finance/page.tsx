import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import ExpenseForm from "@/components/admin/ExpenseForm";
import RangePicker from "@/components/admin/RangePicker";
import { requireAdmin } from "@/features/admin/auth";
import { cookies } from "next/headers";

export const metadata = { title: "Finance" };

export default async function AdminFinancePage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin("finance");
  const sp = await searchParams;
  const rangeKey = sp.range ?? (await cookies()).get("admin_range_finance")?.value ?? "7d";
  const range = rangeKey === "30d" ? 30 : rangeKey === "90d" ? 90 : 7;
  const since = new Date(Date.now() - range * 86400000);

  const [orders, expenses, refunds, codPending, codUnsettled, rtoCharges, gatewayFees, allExpenses] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since }, status: { notIn: ["cancelled", "returned", "refunded", "failed_delivery"] } },
      select: { total: true, shipping: true, items: { select: { qty: true, price: true, product: { select: { costPrice: true } } } } },
    }),
    prisma.expense.aggregate({ _sum: { amount: true }, where: { spentAt: { gte: since } } }),
    prisma.refund.aggregate({ _sum: { amount: true }, where: { status: "processed", processedAt: { gte: since } } }),
    // COD: delivered+ but not yet collected from customer/courier
    prisma.order.aggregate({ _sum: { codAmount: true }, where: { paymentMethod: "cod", codCollectedAt: null, status: { in: ["delivered", "shipped", "out_for_delivery"] } } }),
    // COD collected but courier hasn't settled with us
    prisma.order.aggregate({ _sum: { codAmount: true }, where: { paymentMethod: "cod", codCollectedAt: { not: null }, codSettledAt: null } }),
    prisma.order.aggregate({ _sum: { rtoCharges: true }, where: { rtoAt: { gte: since } } }),
    prisma.payment.aggregate({ _sum: { fee: true }, where: { createdAt: { gte: since } } }),
    prisma.expense.findMany({ where: { spentAt: { gte: since } }, orderBy: { spentAt: "desc" }, take: 50 }),
  ]);

  const grossRevenue = orders.reduce((s, o) => s + o.total, 0);
  const cogs = orders.reduce((s, o) => s + o.items.reduce((si, i) => si + (i.product.costPrice ?? 0) * i.qty, 0), 0);
  const shippingCollected = orders.reduce((s, o) => s + o.shipping, 0);
  const refundTotal = refunds._sum.amount ?? 0;
  const expenseTotal = expenses._sum.amount ?? 0;
  const rtoTotal = rtoCharges._sum.rtoCharges ?? 0;
  const gatewayFeeTotal = gatewayFees._sum.fee ?? 0;
  const netProfit = grossRevenue - cogs - refundTotal - expenseTotal - rtoTotal - gatewayFeeTotal;

  const cards = [
    { label: "Gross Revenue", value: formatPKR(grossRevenue), sub: `${orders.length} orders` },
    { label: "Product Costs (COGS)", value: formatPKR(cogs), sub: "from cost price" },
    { label: "Expenses", value: formatPKR(expenseTotal), sub: "manual entries" },
    { label: "Refunds", value: formatPKR(refundTotal), sub: "processed" },
    { label: "RTO Charges", value: formatPKR(rtoTotal), sub: "courier returns" },
    { label: "Gateway Fees", value: formatPKR(gatewayFeeTotal), sub: "payment providers" },
  ];

  const receivables = [
    { label: "COD uncollected", value: codPending._sum.codAmount ?? 0, note: "delivered/in-transit, not yet paid" },
    { label: "Courier unsettled", value: codUnsettled._sum.codAmount ?? 0, note: "collected, awaiting courier settlement" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Finance</h1>
          <p className="text-sm text-gray-500">Profit &amp; loss, receivables and expenses</p>
        </div>
        <RangePicker
          cookieName="admin_range_finance"
          current={`${range}d`}
          options={[["7d", "7D"], ["30d", "30D"], ["90d", "90D"]]}
        />
      </div>

      <div className={`rounded-3xl p-6 border ${netProfit >= 0 ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200"}`}>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Estimated Net Profit ({range}d)</p>
        <p className={`font-display font-extrabold text-3xl ${netProfit >= 0 ? "text-emerald-700" : "text-red-700"}`}>{formatPKR(netProfit)}</p>
        <p className="text-xs text-gray-500 mt-1">Revenue − product costs − refunds − expenses − RTO − gateway fees. Shipping collected: {formatPKR(shippingCollected)}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white border border-brand-border rounded-2xl p-4">
            <p className="font-display font-extrabold text-lg">{c.value}</p>
            <p className="text-[10px] text-gray-500 font-semibold">{c.label}</p>
            <p className="text-[9px] text-gray-400">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {receivables.map((r) => (
          <div key={r.label} className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-amber-600">COD Receivable</p>
            <p className="font-display font-extrabold text-2xl text-amber-700">{formatPKR(r.value)}</p>
            <p className="text-xs text-amber-600">{r.label} — {r.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-brand-border rounded-3xl overflow-hidden">
          <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Expenses ({allExpenses.length})</h2>
          <div className="divide-y divide-brand-border max-h-96 overflow-y-auto">
            {allExpenses.map((e) => (
              <div key={e.id} className="flex items-center justify-between p-4 text-xs">
                <div>
                  <p className="font-extrabold capitalize">{e.category.replace(/_/g, " ")}</p>
                  <p className="text-gray-500">{e.note ?? "—"} • {e.spentAt.toLocaleDateString("en-PK")}</p>
                </div>
                <p className="font-extrabold text-red-600">−{formatPKR(e.amount)}</p>
              </div>
            ))}
            {allExpenses.length === 0 && <p className="p-5 text-sm text-gray-400">No expenses recorded in this period</p>}
          </div>
        </div>
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-display font-extrabold mb-4">Add Expense</h2>
          <ExpenseForm />
        </div>
      </div>
    </div>
  );
}
