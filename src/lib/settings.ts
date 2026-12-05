import { prisma } from "@/lib/db";
import { cache } from "react";

export const getSettings = cache(async (): Promise<Record<string, string>> => {
  const rows = await prisma.storeSetting.findMany();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
});

export async function getSetting(key: string, fallback = ""): Promise<string> {
  const s = await prisma.storeSetting.findUnique({ where: { key } });
  return s?.value ?? fallback;
}

export async function getBoolSetting(key: string, fallback = false): Promise<boolean> {
  const v = await getSetting(key);
  if (v === "") return fallback;
  return v === "true" || v === "1";
}

export async function getIntSetting(key: string, fallback = 0): Promise<number> {
  const v = await getSetting(key);
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function getJsonSetting<T>(key: string, fallback: T): Promise<T> {
  const v = await getSetting(key);
  if (!v) return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
}

export async function setSetting(key: string, value: string): Promise<void> {
  await prisma.storeSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

// Secret-backed settings — stored AES-256-GCM encrypted (enc:v1: prefix),
// transparently decrypted on read. Use for API tokens/courier keys.
export async function setSecretSetting(key: string, value: string): Promise<void> {
  const { encryptSecret } = await import("@/lib/crypto");
  await setSetting(key, encryptSecret(value));
}

export async function getSecretSetting(key: string, fallback = ""): Promise<string> {
  const { decryptSecret } = await import("@/lib/crypto");
  const v = await getSetting(key, fallback);
  return v === fallback ? fallback : decryptSecret(v);
}
