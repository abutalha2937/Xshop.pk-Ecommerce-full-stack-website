import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { syncMediaLibraryAction } from "@/features/admin/media";
import { MediaGrid, MediaUploader } from "@/components/admin/MediaLibrary";

export const metadata = { title: "Media Library" };

function fmtSize(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default async function AdminMediaPage() {
  await requireAdmin("content");
  // Backfill rows for files uploaded before the library table existed
  await syncMediaLibraryAction();

  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  const isVideo = (a: { mime: string; url: string }) => a.mime.startsWith("video/") || /\.(mp4|webm|mov|3gp|mkv)$/i.test(a.url);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Media Library</h1>
          <p className="text-sm text-gray-500">{assets.length} files — click a card to copy its URL for products, banners, CMS</p>
        </div>
        <MediaUploader />
      </div>

      <MediaGrid
        assets={assets.map((a) => ({
          id: a.id, url: a.url, filename: a.filename, size: fmtSize(a.size), video: isVideo(a),
          createdAt: a.createdAt.toLocaleDateString("en-PK"),
        }))}
      />
    </div>
  );
}
