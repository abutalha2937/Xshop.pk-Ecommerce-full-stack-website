import sharp from "sharp";

export const MOCKUP_STYLES = ["studio", "gradient", "lifestyle", "feature", "feature-mono", "feature-red"] as const;
export type MockupStyle = (typeof MOCKUP_STYLES)[number];

const CANVAS = 1600;

export type MockupText = {
  headline?: string;
  subline?: string;
  focus?: "full" | "left" | "right" | "zoom";
  /** Percent of canvas height to shift the product: negative = up, positive = down. */
  offsetY?: number;
  /** Product size multiplier (1 = default). */
  scale?: number;
};

// Upscale + sharpen a low-res source so cards render crisp on the 1600px
// canvas. Lanczos resize + gentle contrast/saturation + edge sharpening —
// perceived quality is much better even though no new detail is invented.
export async function enhanceImage(input: Buffer): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  const longest = Math.max(meta.width ?? 0, meta.height ?? 0);
  let img = sharp(input);
  if (longest < 2000) {
    img = img.resize({ width: 2000, height: 2000, fit: "inside", kernel: "lanczos3" });
  }
  return img
    .modulate({ brightness: 1.03, saturation: 1.08 })
    .sharpen({ sigma: 1.2, m1: 1.2, m2: 3 })
    .png()
    .toBuffer();
}

async function loadCutout(input: Buffer, scale: number) {
  const buf = await sharp(input)
    .trim()
    .resize({
      width: Math.round(CANVAS * scale),
      height: Math.round(CANVAS * scale),
      fit: "inside",
      kernel: "lanczos3",
    })
    .sharpen({ sigma: 0.8, m1: 1, m2: 2 })
    .png()
    .toBuffer();
  const meta = await sharp(buf).metadata();
  return { buf, width: meta.width ?? CANVAS, height: meta.height ?? CANVAS };
}

async function silhouette(product: Buffer) {
  const { data, info } = await sharp(product).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 10;
    data[i + 1] = 10;
    data[i + 2] = 10;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).blur(22).png().toBuffer();
}

async function reflection(product: Buffer, width: number, height: number, opacity: number) {
  const fade = Buffer.from(
    `<svg width="${width}" height="${height}"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${opacity}"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#f)"/></svg>`
  );
  return sharp(product).flip().composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
}

async function studio(input: Buffer): Promise<Buffer> {
  const product = await loadCutout(input, 0.72);
  const shadow = await silhouette(product.buf);
  const left = Math.round((CANVAS - product.width) / 2);
  const top = Math.round((CANVAS - product.height) / 2) - 20;
  return sharp({
    create: { width: CANVAS, height: CANVAS, channels: 4, background: "#ffffff" },
  })
    .composite([
      { input: shadow, left, top: top + 30 },
      { input: product.buf, left, top },
    ])
    .webp({ quality: 92 })
    .toBuffer();
}

async function gradient(input: Buffer): Promise<Buffer> {
  const product = await loadCutout(input, 0.68);
  const shadow = await silhouette(product.buf);
  const left = Math.round((CANVAS - product.width) / 2);
  const top = Math.round((CANVAS - product.height) / 2) - 30;
  const bg = Buffer.from(
    `<svg width="${CANVAS}" height="${CANVAS}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e31e24"/><stop offset="1" stop-color="#202124"/></linearGradient><radialGradient id="r" cx="0.5" cy="0.42" r="0.55"><stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#r)"/></svg>`
  );
  return sharp(bg)
    .composite([
      { input: shadow, left, top: top + 34 },
      { input: product.buf, left, top },
    ])
    .webp({ quality: 92 })
    .toBuffer();
}

async function lifestyle(input: Buffer): Promise<Buffer> {
  const floorY = Math.round(CANVAS * 0.72);
  const product = await loadCutout(input, 0.56);
  const left = Math.round((CANVAS - product.width) / 2);
  const top = floorY - product.height;
  const shadow = await silhouette(product.buf);
  const refl = await reflection(product.buf, product.width, product.height, 0.4);
  const bg = Buffer.from(
    `<svg width="${CANVAS}" height="${CANVAS}"><defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f1ec"/><stop offset="1" stop-color="#d8d3c8"/></linearGradient><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc9bd"/><stop offset="1" stop-color="#a89f8f"/></linearGradient><radialGradient id="halo" cx="0.5" cy="0.45" r="0.5"><stop offset="0" stop-color="#ffffff" stop-opacity="0.65"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="${floorY}" fill="url(#wall)"/><rect y="${floorY}" width="100%" height="${CANVAS - floorY}" fill="url(#floor)"/><rect width="100%" height="100%" fill="url(#halo)"/></svg>`
  );
  return sharp(bg)
    .composite([
      { input: shadow, left, top: top + 24 },
      { input: refl, left, top: floorY + 2 },
      { input: product.buf, left, top },
    ])
    .webp({ quality: 92 })
    .toBuffer();
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

async function featureCard(
  input: Buffer,
  text: MockupText,
  colors: { from: string; to: string; fg: string }
): Promise<Buffer> {
  // Optional focus crop: punch into one region of the cutout so a single
  // photo can yield "detail shot" cards like BEME's per-feature close-ups.
  let source = input;
  const focus = text.focus ?? "full";
  if (focus !== "full") {
    const trimmed = await sharp(input).trim().toBuffer();
    const tm = await sharp(trimmed).metadata();
    const tw = tm.width ?? 0;
    const th = tm.height ?? 0;
    const w = Math.round(tw * 0.62);
    const l = focus === "left" ? 0 : focus === "right" ? tw - w : Math.round((tw - w) / 2);
    source = await sharp(trimmed).extract({ left: l, top: 0, width: w, height: th }).toBuffer();
  }

  // Product centred on the card: sized to ~85% of the card width (or 66% of
  // its height), vertically centred a touch below the midline so it clears
  // the headline block and keeps a bottom margin.
  const scale = Math.min(1.6, Math.max(0.4, text.scale ?? 1));
  const boxW = Math.round(CANVAS * 0.85 * scale);
  const boxH = Math.round(CANVAS * 0.66 * scale);
  const buf = await sharp(source)
    .trim()
    .resize({ width: boxW, height: boxH, fit: "inside", kernel: "lanczos3" })
    .sharpen({ sigma: 0.8, m1: 1, m2: 2 })
    .png()
    .toBuffer();
  const meta = await sharp(buf).metadata();
  const product = { buf, width: meta.width ?? boxW, height: meta.height ?? boxH };
  const shadow = await silhouette(product.buf);
  const centreY = Math.round(CANVAS * 0.56) + Math.round(((text.offsetY ?? 0) / 100) * CANVAS);
  const left = Math.round((CANVAS - product.width) / 2);
  const top = centreY - Math.round(product.height / 2);

  const m = Math.round(CANVAS * 0.055);
  const headline = esc((text.headline ?? "").trim() || "Premium Quality.");
  const subline = esc((text.subline ?? "").trim() || "Ready to ship.");
  const bg = Buffer.from(
    `<svg width="${CANVAS}" height="${CANVAS}"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${colors.from}"/><stop offset="1" stop-color="${colors.to}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#bg)"/><text x="${m}" y="${Math.round(CANVAS * 0.105)}" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${Math.round(CANVAS * 0.068)}" fill="${colors.fg}">${headline}</text><text x="${m}" y="${Math.round(CANVAS * 0.158)}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${Math.round(CANVAS * 0.038)}" fill="${colors.fg}" fill-opacity="0.8">${subline}</text></svg>`
  );
  return sharp(bg)
    .composite([
      { input: shadow, left, top: top + Math.round(product.height * 0.035) },
      { input: product.buf, left, top },
    ])
    .webp({ quality: 94 })
    .toBuffer();
}

const RENDERERS: Record<MockupStyle, (input: Buffer, text: MockupText) => Promise<Buffer>> = {
  studio: (i) => studio(i),
  gradient: (i) => gradient(i),
  lifestyle: (i) => lifestyle(i),
  feature: (i, t) => featureCard(i, t, { from: "#ffc20e", to: "#f0a000", fg: "#141414" }),
  "feature-mono": (i, t) => featureCard(i, t, { from: "#2d2e32", to: "#101114", fg: "#ffffff" }),
  "feature-red": (i, t) => featureCard(i, t, { from: "#e31e24", to: "#8f0f13", fg: "#ffffff" }),
};

export function renderMockup(input: Buffer, style: MockupStyle, text: MockupText = {}): Promise<Buffer> {
  return RENDERERS[style](input, text);
}
