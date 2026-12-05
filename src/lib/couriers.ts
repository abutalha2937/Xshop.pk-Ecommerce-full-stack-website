import { getSetting, getSecretSetting } from "@/lib/settings";

// Courier adapter system. Each courier is a pluggable adapter with honest
// capability flags — an adapter only claims capabilities once real API
// credentials exist. No invented endpoints: booking/polling return a clear
// "not configured" error until a real integration is wired in.

export type CourierAdapter = {
  key: string;              // tcs | leopards | mnp | trax | postex | manual
  name: string;
  docsUrl: string;          // official API docs reference
  supportsApi: boolean;     // has a real HTTP API integration implemented
  bookShipment(input: BookInput): Promise<BookResult>;
  pollStatus(trackingNumber: string): Promise<PollResult>;
  testConnection(): Promise<{ ok: boolean; error?: string }>;
};

export type BookInput = {
  orderNumber: string; consignee: string; phone: string; address: string;
  city: string; codAmount: number; pieces: number; weightKg?: number; description?: string;
};
export type BookResult = { ok: boolean; trackingNumber?: string; labelUrl?: string; error?: string };
export type PollResult = { ok: boolean; status?: string; history?: { status: string; at: string }[]; error?: string };

function notConfigured(name: string) {
  return { ok: false as const, error: `${name} API not configured — add credentials in Courier Settings, or book manually` };
}

function makeStub(key: string, name: string, docsUrl: string): CourierAdapter {
  return {
    key, name, docsUrl,
    supportsApi: false,
    async bookShipment() { return notConfigured(name); },
    async pollStatus() { return notConfigured(name); },
    async testConnection() {
      const key_ = await getSecretSetting(`courier_${key}_api_key`);
      const enabled = await getSetting(`courier_${key}_enabled`);
      if (enabled !== "true") return { ok: false, error: "Disabled" };
      if (!key_) return { ok: false, error: "No API key saved" };
      return { ok: true };
    },
  };
}

export const COURIER_ADAPTERS: Record<string, CourierAdapter> = {
  tcs: makeStub("tcs", "TCS", "https://www.tcsexpress.com"),
  leopards: makeStub("leopards", "Leopards Courier", "https://www.leopardscourier.com"),
  mnp: makeStub("mnp", "M&P Courier", "https://mulphilog.com"),
  trax: makeStub("trax", "Trax", "https://sonic.pk"),
  postex: makeStub("postex", "PostEx", "https://postex.pk"),
};

export function getCourierAdapter(key: string): CourierAdapter | null {
  return COURIER_ADAPTERS[key] ?? null;
}
