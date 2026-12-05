import { requireAdmin } from "@/features/admin/auth";
import VisitorsLive from "@/components/admin/VisitorsLive";

export const metadata = { title: "Live Visitors" };

export default async function AdminVisitorsPage() {
  await requireAdmin("reports");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Live Visitors</h1>
        <p className="text-sm text-gray-500">Real-time sessions — refreshes every 15 seconds. Anonymous first-party tracking only.</p>
      </div>
      <VisitorsLive />
    </div>
  );
}
