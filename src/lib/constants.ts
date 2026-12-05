// Central domain constants — single source of truth for status/payment/courier
// values stored as strings in the database (SQLite has no enum support).

// ---------- Order statuses (fulfilment lifecycle) ----------
export const ORDER_STATUSES = [
  "pending",            // placed, awaiting staff confirmation (COD flow starts here)
  "confirmed",          // staff confirmed the order
  "processing",         // being prepared
  "on_hold",            // temporarily paused
  "packed",             // packed, awaiting courier
  "ready_for_dispatch", // label created / pickup booked
  "shipped",            // handed to courier (legacy value, kept for back-compat)
  "out_for_delivery",
  "delivered",
  "failed_delivery",    // courier could not deliver → RTO candidate
  "cancelled",
  "return_requested",
  "returned",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Statuses where stock should be restored if the order leaves an active state
export const STOCK_RESTORE_STATUSES: readonly OrderStatus[] = ["cancelled", "returned", "failed_delivery"];
// Statuses meaning the order is still "open" / needs attention
export const OPEN_ORDER_STATUSES: readonly OrderStatus[] = [
  "pending", "confirmed", "processing", "on_hold", "packed", "ready_for_dispatch", "shipped", "out_for_delivery",
];
// Statuses excluded from revenue calculations
export const NON_REVENUE_STATUSES: readonly OrderStatus[] = ["cancelled", "returned", "refunded", "failed_delivery"];

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; badge: string }> = {
  pending:            { label: "Pending",            badge: "bg-amber-100 text-amber-700" },
  confirmed:          { label: "Confirmed",          badge: "bg-blue-100 text-blue-700" },
  processing:         { label: "Processing",         badge: "bg-blue-100 text-blue-700" },
  on_hold:            { label: "On Hold",            badge: "bg-gray-200 text-gray-700" },
  packed:             { label: "Packed",             badge: "bg-indigo-100 text-indigo-700" },
  ready_for_dispatch: { label: "Ready for Dispatch", badge: "bg-indigo-100 text-indigo-700" },
  shipped:            { label: "Shipped",            badge: "bg-violet-100 text-violet-700" },
  out_for_delivery:   { label: "Out for Delivery",   badge: "bg-violet-100 text-violet-700" },
  delivered:          { label: "Delivered",          badge: "bg-emerald-100 text-emerald-700" },
  failed_delivery:    { label: "Failed Delivery",    badge: "bg-red-100 text-red-700" },
  cancelled:          { label: "Cancelled",          badge: "bg-red-100 text-red-700" },
  return_requested:   { label: "Return Requested",   badge: "bg-orange-100 text-orange-700" },
  returned:           { label: "Returned",           badge: "bg-red-100 text-red-700" },
  refunded:           { label: "Refunded",           badge: "bg-rose-100 text-rose-700" },
};

// ---------- Payment ----------
export const PAYMENT_METHODS = ["cod", "bank_transfer", "jazzcash", "easypaisa", "payfast", "raast"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_META: Record<PaymentMethod, { label: string; requiresVerification: boolean }> = {
  cod:           { label: "Cash on Delivery",   requiresVerification: false },
  bank_transfer: { label: "Bank Transfer",      requiresVerification: true },
  jazzcash:      { label: "JazzCash",           requiresVerification: true },
  easypaisa:     { label: "Easypaisa",          requiresVerification: true },
  payfast:       { label: "PayFast",            requiresVerification: false },
  raast:         { label: "Raast",              requiresVerification: true },
};

export const PAYMENT_STATUSES = ["pending", "awaiting_verification", "paid", "failed", "partially_refunded", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; badge: string }> = {
  pending:               { label: "Pending",            badge: "bg-amber-100 text-amber-700" },
  awaiting_verification: { label: "Awaiting Verification", badge: "bg-blue-100 text-blue-700" },
  paid:                  { label: "Paid",               badge: "bg-emerald-100 text-emerald-700" },
  failed:                { label: "Failed",             badge: "bg-red-100 text-red-700" },
  partially_refunded:    { label: "Partially Refunded", badge: "bg-orange-100 text-orange-700" },
  refunded:              { label: "Refunded",           badge: "bg-rose-100 text-rose-700" },
};

// ---------- Couriers (Pakistan) ----------
export const COURIERS = ["manual", "tcs", "leopards", "mnp", "trax", "postex", "other"] as const;
export type Courier = (typeof COURIERS)[number];

export const COURIER_META: Record<Courier, { label: string; trackUrl?: string }> = {
  manual:   { label: "Manual / Self" },
  tcs:      { label: "TCS", trackUrl: "https://www.tcsexpress.com/track/{tracking}" },
  leopards: { label: "Leopards Courier", trackUrl: "https://www.leopardscourier.com/track?cn={tracking}" },
  mnp:      { label: "M&P Courier", trackUrl: "https://mulphilog.com/track/{tracking}" },
  trax:     { label: "Trax", trackUrl: "https://sonic.pk/tracking?tracking_number={tracking}" },
  postex:   { label: "PostEx" },
  other:    { label: "Other" },
};

// ---------- Shipments ----------
export const SHIPMENT_STATUSES = [
  "booked", "pickup_scheduled", "in_transit", "out_for_delivery", "delivered", "failed", "rto", "cancelled",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

// ---------- Returns (RMA pipeline) ----------
export const RMA_STATUSES = [
  "new", "approved", "rejected", "in_transit", "received", "inspected", "restocked", "refunded", "exchanged", "closed",
] as const;
export type RmaStatus = (typeof RMA_STATUSES)[number];

// ---------- Expenses ----------
export const EXPENSE_CATEGORIES = ["courier", "advertising", "gateway_fee", "supplier", "packaging", "rto", "salary", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
