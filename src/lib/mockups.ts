import sharp from "sharp";

export const MOCKUP_STYLES = ["studio", "gradient", "lifestyle"] as const;
export type MockupStyle = (typeof MOCKUP_STYLES)[number];

const CANVAS = 1200;

async function loadCutout(input: Buffer, scale: number) {
  const buf = await sharp(input)
    .trim()
    .resize({
      width: Math.round(CANVAS * scale),
      height: Math.round(CANVAS * scale),
      fit: "inside",
      withoutEnlargement: true,
    })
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
  const floorY = 880;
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

const RENDERERS: Record<MockupStyle, (input: Buffer) => Promise<Buffer>> = { studio, gradient, lifestyle };

export function renderMockup(input: Buffer, style: MockupStyle): Promise<Buffer> {
  return RENDERERS[style](input);
}
