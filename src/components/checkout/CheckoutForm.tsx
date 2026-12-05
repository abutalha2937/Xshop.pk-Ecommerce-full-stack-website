"use client";

import { useActionState, useRef } from "react";
import { placeOrderAction } from "@/features/checkout/actions";
import { trackAddShippingInfo, trackAddPaymentInfo, type TrackItem } from "@/lib/analytics";
import { formatPKR } from "@/lib/utils";

type Line = { title: string; variantName: string | null; qty: number; price: number };

export default function CheckoutForm({
  lines,
  subtotal,
  discount,
  shipping,
  total,
  cities,
  defaultName,
  defaultPhone,
  loggedIn,
  storeCredit,
}: {
  lines: Line[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  cities: { name: string; days: string | null; courier: string | null; fee: number }[];
  defaultName: string;
  defaultPhone: string;
  loggedIn: boolean;
  storeCredit?: number;
}) {
  const [state, formAction, pending] = useActionState(
    async (_prev: { ok: boolean; error?: string } | null, fd: FormData) => {
      return placeOrderAction(fd);
    },
    null
  );

  const trackItems: TrackItem[] = lines.map((l) => ({ id: l.title, name: l.title, price: l.price, qty: l.qty, variant: l.variantName }));
  const shippingFired = useRef(false);
  const paymentFired = useRef(false);
  const fireShipping = () => {
    if (!shippingFired.current) { shippingFired.current = true; trackAddShippingInfo(trackItems, total); }
  };
  const firePayment = () => {
    if (!paymentFired.current) { paymentFired.current = true; trackAddPaymentInfo(trackItems, total); }
  };

  return (
    <form action={formAction} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-extrabold text-base">1. Contact Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Full Name *</label>
              <input name="name" required defaultValue={defaultName} placeholder="Muhammad Bilal" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Mobile Number (03XX-XXXXXXX) *</label>
              <input name="phone" required type="tel" inputMode="tel" defaultValue={defaultPhone} placeholder="0300-1234567" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Email (optional — for order updates)</label>
            <input name="email" type="email" placeholder="you@example.com" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
          </div>
          {!loggedIn && (
            <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
              <input type="checkbox" name="createAccount" className="w-4 h-4 accent-brand-red rounded" />
              Create an account to track orders &amp; save addresses (optional)
            </label>
          )}
        </div>

        <div className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-extrabold text-base">2. Delivery Address</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">City *</label>
              <input
                name="city"
                required
                list="city-suggestions"
                autoComplete="address-level2"
                placeholder="Type your city (e.g. Lahore, Karachi, Gujrat)"
                className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm font-semibold"
              />
              <datalist id="city-suggestions">
                {cities.map((c) => (
                  <option key={c.name} value={c.name}>{c.days ?? ""}</option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Area / Sector</label>
              <input name="area" placeholder="e.g. DHA Phase 5" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Complete Street Address *</label>
            <textarea name="address" required rows={2} placeholder="House #, Street #, Block..." onBlur={(e) => { if (e.target.value.trim()) fireShipping(); }} className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Nearest Landmark</label>
              <input name="landmark" placeholder="Near Main Boulevard" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Order Notes (optional)</label>
              <input name="notes" placeholder="Delivery instructions" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-extrabold text-base">3. Payment Method</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl border-2 border-brand-graphite bg-brand-surface">
              <span className="text-xs font-extrabold">Cash on Delivery (COD)</span>
              <p className="text-[11px] text-gray-500 mt-0.5">Pay cash at your doorstep across Pakistan</p>
            </div>
            <div className="p-3.5 rounded-2xl border-2 border-brand-border opacity-60">
              <span className="text-xs font-extrabold">Online Payments</span>
              <p className="text-[11px] text-gray-500 mt-0.5">JazzCash / EasyPaisa / PayFast — coming soon</p>
            </div>
          </div>
          <input type="hidden" name="paymentMethod" value="cod" />
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-6 space-y-4 sticky top-28">
          <h3 className="font-display font-extrabold text-lg">Order Summary</h3>
          <div className="space-y-2.5 max-h-60 overflow-y-auto border-b border-brand-border pb-4">
            {lines.map((l, i) => (
              <div key={i} className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-gray-700 truncate">{l.qty}× {l.title}{l.variantName ? ` (${l.variantName})` : ""}</span>
                <span className="font-extrabold shrink-0">{formatPKR(l.price * l.qty)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span className="font-bold">{formatPKR(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-emerald-600 font-bold"><span>Discount</span><span>- {formatPKR(discount)}</span></div>}
            <div className="flex justify-between text-gray-600"><span>Shipping</span><span className="font-bold">{shipping === 0 ? "FREE" : formatPKR(shipping)}</span></div>
            <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-brand-border">
              <span>Total Payable (COD)</span>
              <span className="text-brand-red">{formatPKR(total)}</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Coupon Code</label>
            <input name="couponCode" placeholder="e.g. XSHOP10" className="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm font-bold uppercase" />
            <p className="text-[10px] text-gray-400 mt-1">Coupon is validated when you place the order.</p>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Gift Card / Store Credit (optional)</label>
            <input name="giftCardCode" placeholder="GC-XXXX-XXXX-XXXX-XXXX" className="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm font-bold uppercase font-mono" />
            <p className="text-[10px] text-gray-400 mt-1">Balance is deducted from your COD total.</p>
          </div>
          {loggedIn && (storeCredit ?? 0) > 0 && (
            <label className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-3 cursor-pointer">
              <input type="checkbox" name="useCredit" value="1" className="mt-0.5 w-4 h-4 accent-emerald-600" />
              <span className="text-xs">
                <span className="font-extrabold text-emerald-800">Use store credit — {formatPKR(storeCredit!)}</span>
                <span className="block text-emerald-700 mt-0.5">Up to {formatPKR(Math.min(storeCredit!, total))} will be deducted from your COD total.</span>
              </span>
            </label>
          )}
          {state && !state.ok && <p className="text-xs font-bold text-brand-red bg-red-50 border border-red-200 rounded-xl px-3 py-2">{state.error}</p>}
          <button
            type="submit"
            disabled={pending}
            onClick={() => { fireShipping(); firePayment(); }}
            className="w-full py-4 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl shadow-lg transition disabled:opacity-60"
          >
            {pending ? "Placing Order…" : `Place Order (${formatPKR(total)})`}
          </button>
          <p className="text-[11px] text-center text-gray-500">🔒 Prices &amp; stock verified server-side • No account required</p>
        </div>
      </div>
    </form>
  );
}
