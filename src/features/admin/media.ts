"use server";

import path from "path";
import sharp from "sharp";
import { readFile, writeFile } from "fs/promises";
import { requireAdmin, logAdminAction } from "@/features/admin/auth";
import { rateLimit } from "@/lib/rate-limit";

import { removeImageBackground } from "@/lib/bg-removal";
import { MOCKUP_STYLES, renderMockup, enhanceImage } from "@/lib/mockups";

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
  const admin = await requireAdmin("products");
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

// SSRF guard — the server fetches this URL, so internal/loopback/link-local
// hosts must be refused (metadata endpoints, admin panels on the LAN, etc.).
function isPrivateHost(raw: string): boolean {
  try {
    const h = new URL(raw).hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
    if (h === "::1" || h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd")) return true;
    const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (!m) return false;
    const [a, b] = [Number(m[1]), Number(m[2])];
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  } catch {
    return true;
  }
}

// Downloads a remote image URL and stores it in /uploads so the storefront
// never depends on hotlink rules or the remote host staying alive.
export async function ingestImageUrlAction(rawUrl: string): Promise<ImageResult> {
  const admin = await requireAdmin("products");
  if (!admin) return { ok: false, error: "Unauthorized" };
  if (!(await rateLimit("admin-ingest-img", 20, 60_000))) {
    return { ok: false, error: "Too many requests. Try again shortly." };
  }
  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) return { ok: false, error: "Enter a valid http(s) URL" };
  url = unwrapImageUrl(url);
  if (!/^https?:\/\//i.test(url) || isPrivateHost(url)) {
    return { ok: false, error: "That host can't be fetched" };
  }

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
  // Redirects are followed — verify the final URL didn't land on an internal host.
  if (res.url && res.url !== url && isPrivateHost(res.url)) {
    return { ok: false, error: "That host can't be fetched" };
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
  subline = "",
  opts: { offsetY?: number; scale?: number } = {}
): Promise<MockupsResult> {
  const admin = await requireAdmin("products");
  if (!admin) return { ok: false, error: "Unauthorized" };
  if (!(await rateLimit("admin-mockups", 10, 60_000))) {
    return { ok: false, error: "Too many requests. Try again shortly." };
  }
  const resolved = readUpload(imageUrl);
  if ("ok" in resolved) return resolved;
  try {
    // Always cut the subject out first so every style gets a transparent
    // product, then upscale/sharpen so low-res photos still render crisp.
    const cutout = await enhanceImage(await removeImageBackground(await readFile(resolved.file)));
    const text = {
      headline: headline.slice(0, 80),
      subline: subline.slice(0, 80),
      offsetY: opts.offsetY ?? 0,
      scale: opts.scale ?? 1,
    };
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

// Live preview of the yellow feature card exactly as it renders on the
// storefront. The first call removes the background (slow, ~10s) and returns
// a cutoutUrl — pass it back on subsequent calls so slider/text tweaks
// re-render in <1s without re-running the ONNX model.
export async function previewFeatureCardAction(
  imageUrl: string,
  opts: { headline?: string; subline?: string; offsetY?: number; scale?: number; cutoutUrl?: string } = {}
): Promise<{ ok: true; url: string; cutoutUrl?: string } | { ok: false; error: string }> {
  const admin = await requireAdmin("products");
  if (!admin) return { ok: false, error: "Unauthorized" };
  if (!(await rateLimit("admin-card-preview", 30, 60_000))) {
    return { ok: false, error: "Too many requests. Try again shortly." };
  }
  try {
    let cutout: Buffer;
    let cutoutUrl: string | undefined;
    if (opts.cutoutUrl) {
      const cached = readUpload(opts.cutoutUrl);
      if ("ok" in cached) return cached;
      cutout = await readFile(cached.file);
    } else {
      const resolved = readUpload(imageUrl);
      if ("ok" in resolved) return resolved;
      cutout = await enhanceImage(await removeImageBackground(await readFile(resolved.file)));
      const cutoutName = `${resolved.base}-cardcut.png`;
      await writeFile(path.join(UPLOADS_DIR, cutoutName), cutout);
      cutoutUrl = `/uploads/${cutoutName}`;
    }
    const card = await renderMockup(cutout, "feature", {
      headline: (opts.headline ?? "").slice(0, 80),
      subline: (opts.subline ?? "").slice(0, 80),
      offsetY: opts.offsetY ?? 0,
      scale: opts.scale ?? 1,
    });
    const name = `card-preview-${crypto.randomUUID()}.webp`;
    await writeFile(path.join(UPLOADS_DIR, name), card);
    return { ok: true, url: `/uploads/${name}`, cutoutUrl };
  } catch {
    return { ok: false, error: "Preview failed. Try a clearer product photo." };
  }
}



// Media library — syncs files physically present in /public/uploads into
// MediaAsset records (covers uploads that predate the library table).
import { readdir, stat, unlink } from "fs/promises";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

type ActionResult = { ok: boolean; error?: string };
const okResult: ActionResult = { ok: true };

export async function syncMediaLibraryAction(): Promise<ActionResult> {
  await requireAdmin("content");
  const dir = path.join(process.cwd(), "public", "uploads");
  let files: string[] = [];
  try { files = await readdir(dir); } catch { files = []; }
  for (const f of files) {
    const url = `/uploads/${f}`;
    if (await prisma.mediaAsset.findUnique({ where: { url } })) continue;
    try {
      const s = await stat(path.join(dir, f));
      await prisma.mediaAsset.create({ data: { url, filename: f, mime: "unknown", size: s.size } });
    } catch { /* skip unreadable */ }
  }
  return okResult;
}

// Branding tools (Settings → Store & branding) — small one-off image fixes on
// the logo/favicon: background removal, sharpen/upscale, padding trim.
export type BrandingTool = "bg" | "enhance" | "trim";

export async function processBrandingImageAction(imageUrl: string, tool: BrandingTool): Promise<ImageResult> {
  const admin = await requireAdmin("settings");
  if (!admin) return { ok: false, error: "Unauthorized" };
  if (!(await rateLimit("admin-branding-img", 10, 60_000))) {
    return { ok: false, error: "Too many requests. Try again shortly." };
  }
  const resolved = readUpload(imageUrl);
  if ("ok" in resolved) return resolved;
  try {
    const input = await readFile(resolved.file);
    let output: Buffer;
    if (tool === "bg") output = await removeImageBackground(input);
    else if (tool === "enhance") output = await enhanceImage(input);
    else {
      const trimmed = await sharp(input).trim({ threshold: 12 }).png().toBuffer();
      output = trimmed.length < input.length ? trimmed : input;
    }
    const outName = `${resolved.base}-${tool}.png`;
    await writeFile(path.join(UPLOADS_DIR, outName), output);
    await logAdminAction(admin.id, "settings.branding_tool", "upload", outName, { tool });
    return { ok: true, url: `/uploads/${outName}` };
  } catch {
    return { ok: false, error: tool === "bg" ? "Background removal failed. Try a clearer image." : "Processing failed." };
  }
}

export async function deleteMediaAssetAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("content");
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) return { ok: false, error: "Not found" };
  await prisma.mediaAsset.delete({ where: { id } });
  try { await unlink(path.join(process.cwd(), "public", asset.url.replace(/^\/+/, ""))); } catch { /* gone already */ }
  await logAdminAction(admin.id, "media.delete", "mediaAsset", id, { url: asset.url });
  revalidatePath("/admin/media");
  return okResult;
}
