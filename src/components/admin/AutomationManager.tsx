"use client";

import { useActionState, useTransition } from "react";
import { saveAutomationRuleAction, toggleAutomationRuleAction, deleteAutomationRuleAction } from "@/features/admin/automation";
import { AUTOMATION_TRIGGERS, AUTOMATION_ACTIONS } from "@/lib/automation";

const input = "w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs";
const label = "block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1";

export function AutomationRuleForm() {
  const [state, action, pending] = useActionState(saveAutomationRuleAction, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className={label}>Rule name *</label><input name="name" required className={input} placeholder="e.g. Alert on delivered orders" /></div>
      <div>
        <label className={label}>Trigger *</label>
        <select name="trigger" required className={input}>
          {AUTOMATION_TRIGGERS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div><label className={label}>If status</label><input name="condStatus" className={input} placeholder="delivered" /></div>
        <div><label className={label}>Stock ≤</label><input name="condThreshold" type="number" min={0} className={input} /></div>
        <div><label className={label}>Idle min</label><input name="condIdleMinutes" type="number" min={1} className={input} /></div>
      </div>
      <div>
        <label className={label}>Action *</label>
        <select name="action" required className={input}>
          {AUTOMATION_ACTIONS.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
        </select>
      </div>
      <div><label className={label}>Message</label><input name="actionMessage" className={input} placeholder="Alert text" /></div>
      {state && !state.ok && <p className="text-[11px] font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-[11px] font-bold text-emerald-600">Saved</p>}
      <button disabled={pending} className="w-full py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Saving…" : "Create rule"}
      </button>
    </form>
  );
}

export function AutomationRowActions({ id, isActive }: { id: string; isActive: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <button disabled={pending} onClick={() => start(async () => { await toggleAutomationRuleAction(id); })}
        className={`px-2.5 py-1 text-[9px] font-extrabold uppercase rounded-full ${isActive ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
        {isActive ? "On" : "Off"}
      </button>
      <button disabled={pending} onClick={() => { if (confirm("Delete this rule?")) start(async () => { await deleteAutomationRuleAction(id); }); }}
        className="text-[10px] font-extrabold text-gray-400 hover:text-red-500">Delete</button>
    </div>
  );
}
