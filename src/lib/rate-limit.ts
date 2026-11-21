import { headers } from "next/headers";

// Simple in-memory fixed-window rate limiter.
// Suitable for a single-instance deployment; swap for Redis/Upstash in multi-instance prod.
const buckets = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(key: string, limit = 10, windowMs = 60_000): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "local";
  const bucketKey = `${key}:${ip}`;
  const now = Date.now();
  const bucket = buckets.get(bucketKey);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count++;
  return true;
}
