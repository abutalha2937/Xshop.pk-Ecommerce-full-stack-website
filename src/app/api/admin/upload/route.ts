import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

const ALLOWED_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
  ["video/quicktime", "mov"],
]);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

// Verify actual file content — a script renamed to .png must not pass.
const MAGIC: Record<string, (b: Buffer) => boolean> = {
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  webp: (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
  mp4: (b) => b.toString("ascii", 4, 8) === "ftyp",
  webm: (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
  mov: (b) => b.toString("ascii", 4, 8) === "ftyp" || b.toString("ascii", 4, 8) === "moov",
  "3gp": (b) => b.toString("ascii", 4, 8) === "ftyp",
  mkv: (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
};

export async function POST(req: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (!(await rateLimit("admin-upload", 30, 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many uploads. Try again shortly." }, { status: 429 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "No file provided" }, { status: 400 });
  }
  let ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    // Some phones report generic types like application/octet-stream — fall back to extension
    const name = (file.name || "").toLowerCase();
    if (/\.(jpe?g)$/.test(name)) ext = "jpg";
    else if (/\.png$/.test(name)) ext = "png";
    else if (/\.webp$/.test(name)) ext = "webp";
    else if (/\.mp4$/.test(name)) ext = "mp4";
    else if (/\.webm$/.test(name)) ext = "webm";
    else if (/\.mov$/.test(name)) ext = "mov";
    else if (/\.3gp$/.test(name)) ext = "3gp";
    else if (/\.mkv$/.test(name)) ext = "mkv";
  }
  if (!ext) {
    return NextResponse.json({ ok: false, error: "Only JPG, PNG, WebP images or MP4, WebM, MOV videos are allowed" }, { status: 400 });
  }
  const isVideo = file.type.startsWith("video/") || ["mp4", "webm", "mov", "3gp", "mkv"].includes(ext);
  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  const buf = Buffer.from(await file.arrayBuffer());
  if (!buf.length || buf.length > maxBytes) {
    return NextResponse.json({ ok: false, error: `${isVideo ? "Video" : "Image"} must be between 1 byte and ${maxBytes / 1024 / 1024} MB` }, { status: 400 });
  }
  const sniff = MAGIC[ext];
  if (sniff && !sniff(buf)) {
    return NextResponse.json({ ok: false, error: "File content doesn't match its extension" }, { status: 400 });
  }

  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${randomUUID()}.${ext}`;
  await writeFile(path.join(dir, name), buf);

  // Record in the media library — never fails the upload
  try {
    const { prisma } = await import("@/lib/db");
    await prisma.mediaAsset.upsert({
      where: { url: `/uploads/${name}` },
      update: {},
      create: { url: `/uploads/${name}`, filename: file.name || name, mime: file.type || ext, size: buf.length, uploadedBy: admin.id },
    });
  } catch { /* media index is best-effort */ }

  return NextResponse.json({ ok: true, url: `/uploads/${name}` });
}
