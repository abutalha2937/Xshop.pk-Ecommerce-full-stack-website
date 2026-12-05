import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { can } from "@/lib/permissions";
import StaffForm from "@/components/admin/StaffForm";
import TotpSetup from "@/components/admin/TotpSetup";
import { ROLE_LABELS, type AdminRole } from "@/lib/permissions";

export const metadata = { title: "Staff & Permissions" };

export default async function AdminStaffPage() {
  const admin = await requireAdmin();
  const allowed = can(admin.role, "staff", admin.permissions?.split(","));
  if (!allowed) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-3xl p-8 text-center">
        <h1 className="font-display font-extrabold text-xl">Access Restricted</h1>
        <p className="text-sm text-gray-600 mt-2">Only Super Admins can manage staff accounts.</p>
      </div>
    );
  }

  const [staff, audit, logins] = await Promise.all([
    prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.auditLog.findMany({ where: { action: { not: "admin.login" } }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.auditLog.findMany({ where: { action: "admin.login" }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  const nameById = new Map(staff.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Staff &amp; Permissions</h1>
        <p className="text-sm text-gray-500">Create accounts, assign roles, control who can do what.</p>
      </div>

      <section className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Staff Accounts ({staff.length})</h2>
        <div className="divide-y divide-brand-border">
          {staff.map((s) => (
            <details key={s.id} className="group">
              <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-brand-surface/50">
                <div>
                  <p className="text-sm font-extrabold">{s.name}{s.id === admin.id && <span className="ml-2 text-[9px] text-brand-red">(you)</span>}</p>
                  <p className="text-[11px] text-gray-500">{s.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-indigo-100 text-indigo-700 text-[10px] font-extrabold rounded-lg">{ROLE_LABELS[s.role as AdminRole] ?? s.role}</span>
                  <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg ${s.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{s.isActive ? "Active" : "Disabled"}</span>
                </div>
              </summary>
              <div className="px-4 pb-4">
                <StaffForm staff={{ id: s.id, name: s.name, email: s.email, role: s.role, permissions: s.permissions, isActive: s.isActive }} />
                <TotpSetup staffId={s.id} has2fa={!!s.totpSecret} />
                <p className="text-[10px] text-gray-400 mt-2">Last login: {s.lastLoginAt ? s.lastLoginAt.toLocaleString("en-PK") : "never"}</p>
              </div>
            </details>
          ))}
        </div>
        <details className="border-t border-brand-border">
          <summary className="p-4 text-sm font-extrabold text-brand-red cursor-pointer">+ Add Staff Account</summary>
          <div className="px-4 pb-4"><StaffForm /></div>
        </details>
      </section>

      <section className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Login History</h2>
        <div className="divide-y divide-brand-border max-h-64 overflow-y-auto">
          {logins.map((l) => (
            <div key={l.id} className="p-3 text-xs flex items-center justify-between">
              <p className="font-bold">{l.adminId ? nameById.get(l.adminId) ?? "staff" : "unknown"} <span className="font-normal text-gray-500">signed in</span></p>
              <p className="text-gray-400">{l.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>
            </div>
          ))}
          {logins.length === 0 && <p className="p-5 text-sm text-gray-400">No logins recorded</p>}
        </div>
      </section>

      <section className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Recent Activity (Audit Log)</h2>
        <div className="divide-y divide-brand-border max-h-80 overflow-y-auto">
          {audit.map((a) => (
            <div key={a.id} className="p-3 text-xs flex items-center justify-between">
              <div>
                <p className="font-bold">{a.action} {a.entity ? <span className="text-gray-400 font-normal">on {a.entity}</span> : null}</p>
                <p className="text-gray-500">{a.adminId ? nameById.get(a.adminId) ?? "staff" : "system"}</p>
              </div>
              <p className="text-gray-400">{a.createdAt.toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}</p>
            </div>
          ))}
          {audit.length === 0 && <p className="p-5 text-sm text-gray-400">No activity yet</p>}
        </div>
      </section>
    </div>
  );
}
