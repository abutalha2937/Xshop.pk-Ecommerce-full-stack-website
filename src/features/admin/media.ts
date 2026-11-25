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

