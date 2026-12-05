"use client";

import { useActionState } from "react";
import { addExpenseAction } from "@/features/admin/finance";
import { EXPENSE_CATEGORIES } from "@/lib/constants";

export default function ExpenseForm() {
  const [state, action, pending] = useActionState(addExpenseAction, null);
  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";

  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="block text-xs font-bold mb-1">Category</label>
        <select name="category" className={input}>
          {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Amount (PKR)</label>
        <input name="amount" required inputMode="numeric" placeholder="0" className={input} />
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Date</label>
        <input name="spentAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className={input} />
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Note</label>
        <input name="note" placeholder="e.g. TCS invoice #123" className={input} />
      </div>
      {state && !state.ok && <p className="text-xs font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-xs font-bold text-emerald-600">Expense added</p>}
      <button disabled={pending} className="w-full py-3 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Adding…" : "Add Expense"}
      </button>
    </form>
  );
}
