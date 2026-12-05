import crypto from "crypto";

// AES-256-GCM encryption for stored secrets (CAPI tokens, courier keys).
// Key derived from AUTH_SECRET. Values stored as enc:v1:<iv>:<tag>:<cipher>.
// Plaintext values are returned as-is for backward compatibility.

const PREFIX = "enc:v1:";

function key(): Buffer {
  return crypto.createHash("sha256").update(process.env.AUTH_SECRET ?? "dev-fallback").digest();
}

export function encryptSecret(value: string): string {
  if (!value) return value;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${PREFIX}${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${enc.toString("hex")}`;
}

export function decryptSecret(value: string): string {
  if (!value.startsWith(PREFIX)) return value;
  try {
    const [iv, tag, data] = value.slice(PREFIX.length).split(":").map((p) => Buffer.from(p, "hex"));
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

export function maskSecret(value: string): string {
  if (!value) return "";
  return "••••••••";
}
