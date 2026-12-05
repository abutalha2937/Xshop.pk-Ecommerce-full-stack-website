"use client";

import { useState, useTransition } from "react";
import { saveSupplierAction, deleteSupplierAction, createPurchaseOrderAction, updatePoStatusAction, receivePoItemAction } from "@/features/admin/suppliers";

type Supplier = {
  id: string; name: string; contact: string | null; phone: string | null;
  email: string | null; isActive: boolean; purchaseOrders: { id: string }[];
};
type Product = { id: string; name: string; sku: string | null; stock: number; costPrice: number | null };
type PoItem = { id: string; qty: number; receivedQty: number; unitCost: number; product: { name: string } };
type Po = { id: string; poNumber: string; status: string; expectedAt: string | null; notes: string | null; supplier: { name: string }; items: PoItem[] };

const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";

function SupplierForm({ supplier, onDone }: { supplier?: Supplier; onDone: () => void }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await saveSupplierAction({
            id: supplier?.id,
            name: String(fd.get("name") ?? ""),
            contact: String(fd.get("contact") ?? ""),
            phone: String(fd.get("phone") ?? ""),
            email: String(fd.get("email") ?? ""),
            address: String(fd.get("address") ?? ""),
            notes: String(fd.get("notes") ?? ""),
            isActive: fd.get("isActive") === "on",
          });
          if (!r.ok) setError(r.error ?? "Failed");
          else onDone();
        });
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <input name="name" required defaultValue={supplier?.name} placeholder="Supplier name *" className={input} />
        <input name="contact" defaultValue={supplier?.contact ?? ""} placeholder="Contact person" className={input} />
        <input name="phone" defaultValue={supplier?.phone ?? ""} placeholder="Phone" className={input} />
        <input name="email" type="email" defaultValue={supplier?.email ?? ""} placeholder="Email" className={input} />
      </div>
      <input name="address" placeholder="Address" className={input} />
      <input name="notes" placeholder="Notes" className={input} />
      <label className="flex items-center gap-2 text-xs font-bold">
        <input type="checkbox" name="isActive" defaultChecked={supplier?.isActive ?? true} /> Active
      </label>
      {error && <p className="text-xs font-bold text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
          {pending ? "Saving…" : supplier ? "Save Supplier" : "Add Supplier"}
        </button>
        <button type="button" onClick={onDone} className="px-4 py-2 text-xs font-bold text-gray-500">Cancel</button>
      </div>
    </form>
  );
}

function PoForm({ suppliers, products, onDone }: { suppliers: Supplier[]; products: Product[]; onDone: () => void }) {
  const [items, setItems] = useState<{ productId: string; qty: number; unitCost: number }[]>([{ productId: products[0]?.id ?? "", qty: 1, unitCost: products[0]?.costPrice ?? 0 }]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await createPurchaseOrderAction({
            supplierId: String(fd.get("supplierId") ?? ""),
            notes: String(fd.get("notes") ?? ""),
            expectedAt: String(fd.get("expectedAt") ?? ""),
            items: items.filter((i) => i.productId && i.qty > 0),
          });
          if (!r.ok) setError(r.error ?? "Failed"); else onDone();
        });
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <select name="supplierId" required className={input}>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input name="expectedAt" type="date" className={input} />
      </div>
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 items-center">
          <select value={item.productId} onChange={(e) => {
            const p = products.find((p) => p.id === e.target.value);
            setItems(items.map((it, j) => j === i ? { ...it, productId: e.target.value, unitCost: p?.costPrice ?? it.unitCost } : it));
          }} className={input + " flex-1"}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.sku ? ` (${p.sku})` : ""} — stock {p.stock}</option>)}
          </select>
          <input type="number" min={1} value={item.qty} onChange={(e) => setItems(items.map((it, j) => j === i ? { ...it, qty: Number(e.target.value) } : it))} className={input + " w-20"} placeholder="Qty" />
          <input type="number" min={0} value={item.unitCost} onChange={(e) => setItems(items.map((it, j) => j === i ? { ...it, unitCost: Number(e.target.value) } : it))} className={input + " w-28"} placeholder="Cost" />
          <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))} className="text-red-500 font-bold px-2">×</button>
        </div>
      ))}
      <button type="button" onClick={() => setItems([...items, { productId: products[0]?.id ?? "", qty: 1, unitCost: products[0]?.costPrice ?? 0 }])} className="text-xs font-bold text-brand-red">+ Add item</button>
      <input name="notes" placeholder="Notes" className={input} />
      {error && <p className="text-xs font-bold text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
          {pending ? "Creating…" : "Create PO"}
        </button>
        <button type="button" onClick={onDone} className="px-4 py-2 text-xs font-bold text-gray-500">Cancel</button>
      </div>
    </form>
  );
}

function ReceiveButton({ item }: { item: PoItem }) {
  const [pending, start] = useTransition();
  const remaining = item.qty - item.receivedQty;
  if (remaining <= 0) return <span className="text-emerald-600 font-bold text-[10px]">DONE</span>;
  return (
    <button
      onClick={() => {
        const qty = Number(prompt(`Receive qty (max ${remaining}):`, String(remaining)));
        if (qty > 0) start(async () => { await receivePoItemAction(item.id, qty); });
      }}
      disabled={pending}
      className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50"
    >
      {pending ? "…" : `Receive (${remaining} left)`}
    </button>
  );
}

export default function SupplierManager({ suppliers, products, pos }: { suppliers: Supplier[]; products: Product[]; pos: Po[] }) {
  const [mode, setMode] = useState<"list" | "supplier" | "po">("list");
  const [editing, setEditing] = useState<Supplier | undefined>();
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button onClick={() => { setEditing(undefined); setMode("supplier"); }} className="px-4 py-2 bg-brand-red text-white text-xs font-extrabold rounded-xl">+ Supplier</button>
        <button onClick={() => setMode("po")} disabled={!suppliers.length || !products.length} className="px-4 py-2 bg-brand-ink text-white text-xs font-extrabold rounded-xl disabled:opacity-40">+ Purchase Order</button>
      </div>

      {mode === "supplier" && (
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-display font-extrabold mb-4">{editing ? "Edit Supplier" : "New Supplier"}</h2>
          <SupplierForm supplier={editing} onDone={() => setMode("list")} />
        </div>
      )}
      {mode === "po" && (
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-display font-extrabold mb-4">New Purchase Order</h2>
          <PoForm suppliers={suppliers} products={products} onDone={() => setMode("list")} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
          <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Suppliers ({suppliers.length})</h2>
          <div className="divide-y divide-brand-border">
            {suppliers.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-4">
                <div className="text-xs">
                  <p className="font-extrabold">{s.name} {!s.isActive && <span className="text-gray-400">(inactive)</span>}</p>
                  <p className="text-gray-500">{s.contact ?? "—"} • {s.phone ?? "—"} • {s.purchaseOrders.length} POs</p>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => { setEditing(s); setMode("supplier"); }} className="px-2.5 py-1 text-[10px] font-extrabold bg-brand-surface rounded-lg">Edit</button>
                  <button
                    onClick={() => { if (confirm("Delete supplier?")) start(async () => { await deleteSupplierAction(s.id); }); }}
                    className="px-2.5 py-1 text-[10px] font-extrabold text-red-600 bg-red-50 rounded-lg"
                  >Delete</button>
                </div>
              </div>
            ))}
            {suppliers.length === 0 && <p className="p-5 text-sm text-gray-400">No suppliers yet</p>}
          </div>
        </div>

        <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
          <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Purchase Orders ({pos.length})</h2>
          <div className="divide-y divide-brand-border max-h-[32rem] overflow-y-auto">
            {pos.map((po) => (
              <div key={po.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs">
                    <p className="font-extrabold">{po.poNumber} — {po.supplier.name}</p>
                    <p className="text-gray-500">{po.items.length} items{po.expectedAt ? ` • expected ${new Date(po.expectedAt).toLocaleDateString("en-PK")}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                      po.status === "received" ? "bg-emerald-100 text-emerald-700"
                      : po.status === "cancelled" ? "bg-red-100 text-red-600"
                      : po.status === "partially_received" ? "bg-amber-100 text-amber-700"
                      : "bg-gray-100 text-gray-600"
                    }`}>{po.status.replace(/_/g, " ")}</span>
                    {po.status === "draft" && (
                      <>
                        <button onClick={() => start(async () => { await updatePoStatusAction(po.id, "ordered"); })} className="px-2 py-1 text-[10px] font-extrabold bg-blue-600 text-white rounded-lg">Mark Ordered</button>
                        <button onClick={() => start(async () => { await updatePoStatusAction(po.id, "cancelled"); })} className="px-2 py-1 text-[10px] font-extrabold text-red-600 rounded-lg">Cancel</button>
                      </>
                    )}
                    {po.status === "partially_received" && (
                      <button onClick={() => { if (confirm("Cancel PO? Remaining quantities won't be received.")) start(async () => { await updatePoStatusAction(po.id, "cancelled"); }); }} className="px-2 py-1 text-[10px] font-extrabold text-red-600 rounded-lg">Cancel</button>
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  {po.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-[11px] bg-brand-surface rounded-lg px-3 py-1.5">
                      <span>{item.product.name} — {item.receivedQty}/{item.qty} @ {item.unitCost}</span>
                      {(po.status === "ordered" || po.status === "partially_received") && <ReceiveButton item={item} />}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {pos.length === 0 && <p className="p-5 text-sm text-gray-400">No purchase orders yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
