"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveProductAction } from "@/features/admin/products";

type Variant = { id?: string; name: string; sku: string; price: string; stock: string; isActive: boolean };
type Spec = { key: string; value: string };

export default function ProductForm({
  product,
  categories,
  brands,
}: {
  product?: {
    id: string; title: string; sku: string | null; brandId: string | null; categoryId: string | null;
    shortDesc: string | null; description: string | null; price: number; compareAtPrice: number | null;
    costPrice: number | null; stock: number; status: string; isFeatured: boolean; isBestSeller: boolean;
    isNewArrival: boolean; isOnSale: boolean; warranty: string | null; seoTitle: string | null;
    seoDesc: string | null; specs: unknown;
    variants: { id: string; name: string; sku: string | null; price: number | null; stock: number; isActive: boolean }[];
    images: { url: string }[];
  };
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(saveProductAction, null);
  const [variants, setVariants] = useState<Variant[]>(
    product?.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku ?? "", price: v.price?.toString() ?? "", stock: v.stock.toString(), isActive: v.isActive })) ??
    [{ name: "", sku: "", price: "", stock: "", isActive: true }]
  );
  const [images, setImages] = useState<string[]>(product?.images.map((i) => i.url) ?? [""]);
  const [specs, setSpecs] = useState<Spec[]>(
    Object.entries((product?.specs ?? {}) as Record<string, string>).map(([key, value]) => ({ key, value }))
  );

  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
  const label = "block text-xs font-bold mb-1";

  return (
    <form action={action} className="space-y-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, price: v.price ? Number(v.price) : null, stock: Number(v.stock) || 0, isActive: v.isActive })))} />
      <input type="hidden" name="images" value={JSON.stringify(images.filter((i) => i.trim()))} />
      <input type="hidden" name="specs" value={JSON.stringify(Object.fromEntries(specs.filter((s) => s.key.trim()).map((s) => [s.key, s.value])))} />

      {/* Basic */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold">Basic Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className={label}>Product Title *</label>
            <input name="title" required defaultValue={product?.title} className={input} />
          </div>
          <div>
            <label className={label}>SKU</label>
            <input name="sku" defaultValue={product?.sku ?? ""} className={input} />
          </div>
          <div>
            <label className={label}>Category</label>
            <select name="categoryId" defaultValue={product?.categoryId ?? ""} className={input}>
              <option value="">— None —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Brand</label>
            <select name="brandId" defaultValue={product?.brandId ?? ""} className={input}>
              <option value="">— None —</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Warranty</label>
            <input name="warranty" defaultValue={product?.warranty ?? ""} placeholder="1-Year XSHOP.PK Replacement" className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Short Description (specs bar)</label>
            <input name="shortDesc" defaultValue={product?.shortDesc ?? ""} placeholder="15W Qi2 | CNC Alloy | 360°" className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Full Description *</label>
            <textarea name="description" required rows={6} defaultValue={product?.description ?? ""} className={input} />
          </div>
        </div>
      </section>

      {/* Pricing & Stock */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold">Pricing &amp; Inventory</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div><label className={label}>Sale Price (PKR) *</label><input name="price" type="number" min="0" required defaultValue={product?.price} className={input} /></div>
          <div><label className={label}>Compare-At Price</label><input name="compareAtPrice" type="number" min="0" defaultValue={product?.compareAtPrice ?? ""} className={input} /></div>
          <div><label className={label}>Cost Price (admin)</label><input name="costPrice" type="number" min="0" defaultValue={product?.costPrice ?? ""} className={input} /></div>
          <div><label className={label}>Stock *</label><input name="stock" type="number" min="0" required defaultValue={product?.stock ?? 0} className={input} /></div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured} className="accent-brand-red" /> Featured</label>
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="isBestSeller" defaultChecked={product?.isBestSeller} className="accent-brand-red" /> Best Seller</label>
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="isNewArrival" defaultChecked={product?.isNewArrival} className="accent-brand-red" /> New Arrival</label>
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="isOnSale" defaultChecked={product?.isOnSale} className="accent-brand-red" /> On Sale</label>
        </div>
        <div>
          <label className={label}>Status</label>
          <select name="status" defaultValue={product?.status ?? "draft"} className={input}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </section>

      {/* Images */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold">Images</h2>
          <button type="button" onClick={() => setImages([...images, ""])} className="text-xs font-bold text-brand-red">+ Add Image URL</button>
        </div>
        <p className="text-[11px] text-gray-500">First image is the main image. Paste image URLs (admin file upload coming in a later phase).</p>
        {images.map((url, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="text-xs font-bold text-gray-400 w-6">{i + 1}.</span>
            {url && <img src={url} alt="" className="w-12 h-12 rounded-lg object-cover border border-brand-border bg-brand-surface" />}
            <input value={url} onChange={(e) => setImages(images.map((u, j) => (j === i ? e.target.value : u)))} placeholder="https://..." className={input} />
            <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} className="text-brand-red text-xs font-bold px-2">✕</button>
          </div>
        ))}
      </section>

      {/* Variants */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold">Variants (Color / Size / Model)</h2>
          <button type="button" onClick={() => setVariants([...variants, { name: "", sku: "", price: "", stock: "", isActive: true }])} className="text-xs font-bold text-brand-red">+ Add Variant</button>
        </div>
        {variants.map((v, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center bg-brand-surface rounded-xl p-3">
            <input value={v.name} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Name *" className={input} />
            <input value={v.sku} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)))} placeholder="SKU" className={input} />
            <input value={v.price} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} placeholder="Price" type="number" className={input} />
            <input value={v.stock} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} placeholder="Stock" type="number" className={input} />
            <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" checked={v.isActive} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, isActive: e.target.checked } : x)))} className="accent-brand-red" /> Active</label>
            <button type="button" onClick={() => setVariants(variants.filter((_, j) => j !== i))} className="text-brand-red text-xs font-bold">Remove</button>
          </div>
        ))}
      </section>

      {/* Specs */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold">Specifications Table</h2>
          <button type="button" onClick={() => setSpecs([...specs, { key: "", value: "" }])} className="text-xs font-bold text-brand-red">+ Add Row</button>
        </div>
        {specs.map((s, i) => (
          <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
            <input value={s.key} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} placeholder="Spec name" className={input} />
            <input value={s.value} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} placeholder="Value" className={input} />
            <button type="button" onClick={() => setSpecs(specs.filter((_, j) => j !== i))} className="text-brand-red text-xs font-bold px-2">✕</button>
          </div>
        ))}
      </section>

      {/* SEO */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold">SEO</h2>
        <div><label className={label}>SEO Title</label><input name="seoTitle" defaultValue={product?.seoTitle ?? ""} className={input} /></div>
        <div><label className={label}>Meta Description</label><textarea name="seoDesc" rows={2} defaultValue={product?.seoDesc ?? ""} className={input} /></div>
      </section>

      {state && !state.ok && <p className="text-sm font-bold text-brand-red bg-red-50 border border-red-200 rounded-xl px-4 py-3">{state.error}</p>}
      {state?.ok && <p className="text-sm font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">Saved!</p>}

      <div className="flex gap-3">
        <button disabled={pending} className="px-8 py-3.5 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl transition disabled:opacity-60">
          {pending ? "Saving…" : product ? "Save Changes" : "Create Product"}
        </button>
        <Link href="/admin/products" className="px-6 py-3.5 bg-white border border-brand-border font-bold text-sm rounded-xl">Cancel</Link>
      </div>
    </form>
  );
}
