import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatPKR(num: number): string {
  return "Rs. " + num.toLocaleString("en-PK");
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function discountPct(price: number, compareAt?: number | null): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function formatPkPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("92") ? "0" + digits.slice(2) : digits;
  return local;
}

export function isValidPkPhone(phone: string): boolean {
  return /^03\d{9}$/.test(formatPkPhone(phone));
}

const VIDEO_EXT = /\.(mp4|webm|mov|m4v|3gp|mkv|avi|ogv)(\?|#|$)/i;
export function isVideoUrl(url: string | null | undefined): boolean {
  return !!url && VIDEO_EXT.test(url);
}

export const PK_PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Gilgit-Baltistan", "Azad Kashmir", "Islamabad Capital Territory"];
