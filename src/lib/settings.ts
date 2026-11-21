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
