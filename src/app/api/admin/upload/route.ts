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
]);
const MAX_BYTES = 8 * 1024 * 1024;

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
  const ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    return NextResponse.json({ ok: false, error: "Only JPG, PNG or WebP images are allowed" }, { status: 400 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  if (!buf.length || buf.length > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: "Image must be between 1 byte and 8 MB" }, { status: 400 });
  }

  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${randomUUID()}.${ext}`;
  await writeFile(path.join(dir, name), buf);

  return NextResponse.json({ ok: true, url: `/uploads/${name}` });
}
