import crypto from "crypto";

// RFC 6238 TOTP — 6-digit codes, 30s steps, ±1 step window. No external deps.

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function b32encode(buf: Buffer): string {
  let bits = 0, val = 0, out = "";
  for (const b of buf) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits) out += B32[(val << (5 - bits)) & 31];
  return out;
}

function b32decode(s: string): Buffer {
  let bits = 0, val = 0;
  const out: number[] = [];
  for (const c of s.toUpperCase().replace(/=+$/, "")) {
    const i = B32.indexOf(c);
    if (i < 0) continue;
    val = (val << 5) | i;
    bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return Buffer.from(out);
}

export function generateTotpSecret(): string {
  return b32encode(crypto.randomBytes(20));
}

function hotp(secret: string, counter: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", b32decode(secret)).update(msg).digest();
  const o = h[19] & 0xf;
  const code = (((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000;
  return String(code).padStart(6, "0");
}

export function totpNow(secret: string, stepOffset = 0): string {
  return hotp(secret, Math.floor(Date.now() / 30_000) + stepOffset);
}

export function verifyTotp(secret: string, code: string): boolean {
  const c = code.replace(/[\s-]/g, "");
  if (!/^\d{6}$/.test(c)) return false;
  return [-1, 0, 1].some((s) => {
    const expected = totpNow(secret, s);
    return expected.length === c.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(c));
  });
}

export function otpauthUrl(secret: string, account: string, issuer = "XSHOP.PK"): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
}
