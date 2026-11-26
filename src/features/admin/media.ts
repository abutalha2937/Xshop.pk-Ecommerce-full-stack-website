"use server";

import path from "path";
import { readFile, writeFile } from "fs/promises";
import { getAdminSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { logAdminAction } from "@/features/admin/auth";
import { removeImageBackground } from "@/lib/bg-removal";
import { MOCKUP_STYLES, renderMockup } from "@/lib/mockups";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

type ImageResult = { ok: true; url: string } | { ok: false; error: string };
type MockupsResult = { ok: true; mockups: { style: string; url: string }[] } | { ok: false; error: string };

function readUpload(imageUrl: string): { file: string; base: string } | { ok: false; error: string } {
  if (!imageUrl.startsWith("/uploads/")) {
    return { ok: false, error: "Only locally uploaded images can be processed" };
  }
  const name = path.basename(imageUrl);
  const file = path.join(UPLOADS_DIR, name);
  if (!file.startsWith(UPLOADS_DIR)) {
    return { ok: false, error: "Invalid image path" };
  }
  return { file, base: name.replace(/\.[^.]+$/, "") };
}

export async function removeBackgroundAction(imageUrl: string): Promise<ImageResult> {
  const admin = await getAdminSession();
  if (!admin) return { ok: false, error: "Unauthorized" };
  if (!(await rateLimit("admin-bg-remove", 10, 60_000))) {
    return { ok: false, error: "Too many requests. Try again shortly." };
  }
  const resolved = readUpload(imageUrl);
  if ("ok" in resolved) return resolved;
  try {
    const output = await removeImageBackground(await readFile(resolved.file));
    const outName = `${resolved.base}-cutout.png`;
    await writeFile(path.join(UPLOADS_DIR, outName), output);
    await logAdminAction(admin.id, "product.image_bg_removed", "upload", outName);
    return { ok: true, url: `/uploads/${outName}` };
  } catch {
    return { ok: false, error: "Background removal failed. Try a clearer product photo." };
  }
}

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

// Search engines (Bing/Google Images) wrap the real image URL inside a
// viewer-page URL — pull the direct link back out when one is embedded.
function unwrapImageUrl(raw: string): string {
  try {
    const u = new URL(raw);
    for (const key of ["mediaurl", "imgurl", "url", "u"]) {
      const v = u.searchParams.get(key);
      if (v && /^https?:\/\//i.test(v)) return v;
    }
  } catch { /* not a parseable URL */ }
  return raw;
}

// Downloads a remote image URL and stores it in /uploads so the storefront
// never depends on hotlink rules or the remote host staying alive.
export async function ingestImageUrlAction(rawUrl: string): Promise<ImageResult> {
  const admin = await getAdminSession();
  if (!admin) return { ok: false, error: "Unauthorized" };
  if (!(await rateLimit("admin-ingest-img", 20, 60_000))) {
    return { ok: false, error: "Too many requests. Try again shortly." };
  }
  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) return { ok: false, error: "Enter a valid http(s) URL" };
  url = unwrapImageUrl(url);

  let res: Response;
  try {
    res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "image/avif,image/webp,image/*,*/*;q=0.8",
      },
    });
  } catch {
    return { ok: false, error: "Could not download that URL" };
  }
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = EXT_BY_TYPE[type];
  if (!res.ok || !ext) {
    return { ok: false, error: "That link opens a web page, not an image file" };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 15 * 1024 * 1024) return { ok: false, error: "Image is larger than 15 MB" };
  if (buf.length < 512) return { ok: false, error: "Downloaded file looks invalid" };
  const outName = `${crypto.randomUUID()}${ext}`;
  await writeFile(path.join(UPLOADS_DIR, outName), buf);
  await logAdminAction(admin.id, "product.image_ingested", "upload", outName);
  return { ok: true, url: `/uploads/${outName}` };
}

export async function generateMockupsAction(
  imageUrl: string,
  headline = "",
  subline = ""
): Promise<MockupsResult> {
  const admin = await getAdminSession();
  if (!admin) return { ok: false, error: "Unauthorized" };
  if (!(await rateLimit("admin-mockups", 10, 60_000))) {
    return { ok: false, error: "Too many requests. Try again shortly." };
  }
  const resolved = readUpload(imageUrl);
  if ("ok" in resolved) return resolved;
  try {
    // Always cut the subject out first so every style gets a transparent product.
    const cutout = await removeImageBackground(await readFile(resolved.file));
    const text = { headline: headline.slice(0, 80), subline: subline.slice(0, 80) };
    const mockups = await Promise.all(
      MOCKUP_STYLES.map(async (style) => {
        const outName = `${resolved.base}-${style}.webp`;
        await writeFile(path.join(UPLOADS_DIR, outName), await renderMockup(cutout, style, text));
        return { style, url: `/uploads/${outName}` };
      })
    );
    await logAdminAction(admin.id, "product.image_mockups", "upload", resolved.base, { count: mockups.length });
    return { ok: true, mockups };
  } catch {
    return { ok: false, error: "Mockup generation failed. Try a clearer product photo." };
  }
}

