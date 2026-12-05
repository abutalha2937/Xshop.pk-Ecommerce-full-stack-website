"use client";

import { useActionState, useState } from "react";
import { saveStaffAction } from "@/features/admin/staff";
import { ADMIN_ROLES, ROLE_LABELS } from "@/lib/permissions";

type Staff = { id: string; name: string; email: string; role: string; permissions: string | null; isActive: boolean };

// One checkbox per admin section — matches the permission strings used by
// the sidebar and every server action.
const SECTION_PERMS: [string, string][] = [
  ["dashboard", "Dashboard"],
  ["orders", "Orders"],
  ["shipments", "Shipping & COD"],
  ["products", "Products"],
  ["categories", "Collections"],
  ["inventory", "Inventory & POs"],
  ["customers", "Customers"],
  ["corporate", "Returns & Quotes"],
  ["coupons", "Discounts"],
  ["reviews", "Reviews"],
  ["content", "Pages & CMS"],
  ["banners", "Banners & Media"],
  ["integrations", "Marketing & SEO"],
  ["finance", "Finance"],
  ["reports", "Analytics & Reports"],
  ["settings", "Settings"],
  ["staff", "Staff & Access"],
];

export default function StaffForm({ staff }: { staff?: Staff }) {
  const [state, action, pending] = useActionState(saveStaffAction, null);
  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-xs";

  // permissions column: comma list like "only,dashboard,orders"
  const initial = (staff?.permissions ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  const [restrict, setRestrict] = useState(initial.includes("only"));
  const [checked, setChecked] = useState<Set<string>>(new Set(initial.filter((p) => p !== "only")));
  const permValue = [...(restrict ? ["only"] : []), ...checked].join(",");

  const toggle = (perm: string) =>
    setChecked((s) => {
      const next = new Set(s);
      if (next.has(perm)) next.delete(perm); else next.add(perm);
      return next;
    });

  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {staff && <input type="hidden" name="id" value={staff.id} />}
        <input name="name" required defaultValue={staff?.name} placeholder="Full name" className={input} />
        <input name="email" required type="email" defaultValue={staff?.email} placeholder="Email" className={input} />
        <input name="password" type="password" placeholder={staff ? "New password (blank = keep)" : "Password (8+ chars)"} autoComplete="new-password" className={input} />
        <select name="role" defaultValue={staff?.role ?? "staff"} className={input}>
          {ADMIN_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
        <select name="isActive" defaultValue={String(staff?.isActive ?? true)} className={input}>
          <option value="true">Active</option>
          <option value="false">Disabled</option>
        </select>
      </div>

      <div className="bg-brand-surface border border-brand-border rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-[11px] font-extrabold">Section access</p>
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={() => setChecked(new Set(SECTION_PERMS.map(([p]) => p)))}
              className="px-2.5 py-1 border border-brand-border bg-white text-[10px] font-extrabold rounded-lg hover:border-brand-red hover:text-brand-red transition">
              Select all
            </button>
            <button type="button" onClick={() => setChecked(new Set())}
              className="px-2.5 py-1 border border-brand-border bg-white text-[10px] font-extrabold rounded-lg hover:border-gray-400 transition">
              Clear all
            </button>
            <label className="flex items-center gap-2 text-[10px] font-bold text-gray-600 cursor-pointer">
              <input type="checkbox" checked={restrict} onChange={(e) => setRestrict(e.target.checked)} className="accent-brand-red" />
              Restrict to selected sections only <span className="text-gray-400 font-normal">(role is ignored)</span>
            </label>
          </div>
        </div>
        <p className="text-[10px] text-gray-500">
          {restrict
            ? "This account can ONLY open the checked sections — everything else is hidden and blocked."
            : "Checked sections are added on top of what the role already allows."}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-1.5">
          {SECTION_PERMS.map(([perm, lbl]) => (
            <label key={perm} className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
              <input type="checkbox" checked={checked.has(perm)} onChange={() => toggle(perm)} className="accent-brand-red" />
              {lbl}
            </label>
          ))}
        </div>
        <input type="hidden" name="permissions" value={permValue} />
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {state && !state.ok && <p className="text-xs font-bold text-red-600">{state.error}</p>}
        {state?.ok && <p className="text-xs font-bold text-emerald-600">Saved</p>}
        <button disabled={pending} className="px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
          {pending ? "Saving…" : staff ? "Update" : "Create Staff"}
        </button>
      </div>
    </form>
  );
}
