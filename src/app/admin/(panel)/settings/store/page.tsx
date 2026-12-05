import { prisma } from "@/lib/db";
import StoreConfigForm from "@/components/admin/StoreConfigForm";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Store & Branding" };

export default async function StoreConfigPage() {
  await requireAdmin("settings");
  const settings = await prisma.storeSetting.findMany();
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Store &amp; Branding</h1>
        <p className="text-sm text-gray-500">Logo, favicon, domains, tax, checkout behaviour and notification providers — set once, rarely changed.</p>
      </div>
      <StoreConfigForm settings={map} />
    </div>
  );
}
