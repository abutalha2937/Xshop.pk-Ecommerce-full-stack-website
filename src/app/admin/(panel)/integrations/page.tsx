import { prisma } from "@/lib/db";
import IntegrationsForm from "@/components/admin/IntegrationsForm";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Integrations" };

export default async function AdminIntegrationsPage() {
  await requireAdmin("integrations");
  const settings = await prisma.storeSetting.findMany();
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Integrations &amp; Pixels</h1>
        <p className="text-xs text-gray-500 mt-1">Connect Meta Pixel, Google Analytics, TikTok and other marketing platforms — no code changes needed.</p>
      </div>
      <IntegrationsForm settings={map} />
    </div>
  );
}
