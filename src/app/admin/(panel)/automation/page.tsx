import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { evaluateAbandonedCarts, AUTOMATION_TRIGGERS, AUTOMATION_ACTIONS } from "@/lib/automation";
import { AutomationRuleForm, AutomationRowActions } from "@/components/admin/AutomationManager";

export const metadata = { title: "Automation" };

export default async function AdminAutomationPage() {
  await requireAdmin("settings");
  // Lazy schedule: evaluate idle carts on page view (acts as the abandoned-cart poll)
  await evaluateAbandonedCarts().catch(() => {});

  const [rules, runs] = await Promise.all([
    prisma.automationRule.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { runs: true } } } }),
    prisma.automationRun.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { rule: { select: { name: true } } } }),
  ]);

  const triggerName = (k: string) => AUTOMATION_TRIGGERS.find((t) => t.key === k)?.label ?? k;
  const actionName = (k: string) => AUTOMATION_ACTIONS.find((a) => a.key === k)?.label ?? k;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Workflow Automation</h1>
        <p className="text-sm text-gray-500">Trigger → condition → action. Each rule runs once per event — duplicate events can never re-fire it.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
            <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Rules ({rules.length})</h2>
            <div className="divide-y divide-brand-border">
              {rules.map((r) => {
                const cond = (r.condition as { status?: string; threshold?: number; idleMinutes?: number }) ?? {};
                const condText = [cond.status && `status=${cond.status}`, cond.threshold != null && `≤${cond.threshold}`, cond.idleMinutes != null && `idle ${cond.idleMinutes}m`].filter(Boolean).join(", ");
                return (
                  <div key={r.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-xs font-extrabold">{r.name}</p>
                      <p className="text-[10px] text-gray-500">{triggerName(r.trigger)}{condText ? ` · if ${condText}` : ""} → {actionName(r.action)} · {r._count.runs} runs</p>
                    </div>
                    <AutomationRowActions id={r.id} isActive={r.isActive} />
                  </div>
                );
              })}
              {rules.length === 0 && <p className="p-5 text-sm text-gray-400">No rules yet — create one on the right</p>}
            </div>
          </div>

          <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
            <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Recent runs ({runs.length})</h2>
            <div className="divide-y divide-brand-border max-h-80 overflow-y-auto">
              {runs.map((r) => (
                <div key={r.id} className="px-5 py-2.5 text-[11px]">
                  <span className="font-extrabold">{r.rule.name}</span>
                  <span className="text-gray-500"> — {r.detail} · {r.entityType}/{r.entityId.slice(0, 8)}</span>
                  <span className="text-gray-400 float-right">{r.createdAt.toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}</span>
                </div>
              ))}
              {runs.length === 0 && <p className="p-5 text-sm text-gray-400">No runs yet</p>}
            </div>
          </div>
        </div>

        <div className="bg-white border border-brand-border rounded-3xl p-5 h-fit">
          <h2 className="font-display font-extrabold text-sm mb-4">New rule</h2>
          <AutomationRuleForm />
        </div>
      </div>
    </div>
  );
}
