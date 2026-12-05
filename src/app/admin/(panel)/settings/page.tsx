import { prisma } from "@/lib/db";
import SettingsForm from "@/components/admin/SettingsForm";
import CityManager from "@/components/admin/CityManager";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireAdmin("settings");
  const [settings, cities] = await Promise.all([
    prisma.storeSetting.findMany(),
    prisma.city.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Store Settings</h1>
          <p className="text-sm text-gray-500">Day-to-day store details — contact info, shipping, announcement.</p>
        </div>
        <a href="/admin/settings/store" className="text-xs font-extrabold text-brand-red hover:underline">Store &amp; Branding →</a>
      </div>
      <SettingsForm settings={map} />
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Delivery Cities &amp; Courier Rates</h2>
          <p className="text-xs text-gray-500">Shown at checkout — drives shipping fee and ETA display.</p>
        </div>
        <CityManager cities={cities} />
      </section>
    </div>
  );
}
