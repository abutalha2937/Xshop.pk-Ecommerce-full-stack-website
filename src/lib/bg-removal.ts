import { removeBackground } from "@imgly/background-removal-node";

function detectMime(buf: Buffer): string {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf.length > 4 && buf[0] === 0x89 && buf[1] === 0x50) return "image/png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return "image/jpeg";
}

// Local ONNX-based background removal. The model is downloaded/cached on first
// run, after which processing works fully offline — no external API is used.
export async function removeImageBackground(input: Buffer): Promise<Buffer> {
  const source = new Blob([new Uint8Array(input)], { type: detectMime(input) });
  const result = await removeBackground(source, {
    model: "medium",
    output: { format: "image/png", quality: 1 },
  });
  return Buffer.from(await result.arrayBuffer());
}
