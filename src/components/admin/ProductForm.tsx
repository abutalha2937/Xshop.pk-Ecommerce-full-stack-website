"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { saveProductAction } from "@/features/admin/products";
import { removeBackgroundAction, generateMockupsAction, ingestImageUrlAction } from "@/features/admin/media";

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
    images: { url: string; isHighlight?: boolean }[];
  };
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(saveProductAction, null);
  const [variants, setVariants] = useState<Variant[]>(
    product?.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku ?? "", price: v.price?.toString() ?? "", stock: v.stock.toString(), isActive: v.isActive })) ??
    [{ name: "", sku: "", price: "", stock: "", isActive: true }]
  );
  const [images, setImages] = useState<{ url: string; hl: boolean }[]>(
    product?.images.map((i) => ({ url: i.url, hl: !!i.isHighlight })) ?? [{ url: "", hl: false }]
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState<Record<number, string>>({});
  const [generated, setGenerated] = useState<Record<number, { style: string; url: string }[]>>({});
  const [featureText, setFeatureText] = useState<Record<number, { headline: string; subline: string }>>({});
  const [aiError, setAiError] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState<Record<number, boolean>>({});
  const [urlErrors, setUrlErrors] = useState<Record<number, string>>({});

  // Remote URLs get downloaded to /uploads server-side so they always render
  // on the storefront regardless of hotlink rules or dead hosts.
  async function ingestRemoteUrl(i: number) {
    const value = (imagesRef.current[i]?.url ?? "").trim();
    if (!/^https?:\/\//i.test(value)) return;
    setIngesting((s) => ({ ...s, [i]: true }));
    try {
      const res = await ingestImageUrlAction(value);
      if (res.ok) {
        setImages((prev) => prev.map((u, j) => (j === i ? { ...u, url: res.url } : u)));
      } else {
        setUrlErrors((e) => ({ ...e, [i]: res.error }));
      }
    } finally {
      setIngesting((s) => { const n = { ...s }; delete n[i]; return n; });
    }
  }
  const imagesRef = useRef(images);
  imagesRef.current = images;

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setAiError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.ok) setImages((prev) => [...prev.filter((u) => u.url.trim()), { url: data.url, hl: false }]);
      else setAiError(data.error ?? "Upload failed");
    } catch {
      setAiError("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function processImage(i: number, kind: "bg" | "mockups") {
    const url = images[i].url;
    setProcessing((p) => ({ ...p, [i]: kind }));
    setAiError(null);
    try {
      if (kind === "bg") {
        const res = await removeBackgroundAction(url);
        if (res.ok) setGenerated((g) => ({ ...g, [i]: [...(g[i] ?? []), { style: "cutout", url: res.url }] }));
        else setAiError(res.error);
      } else {
        const res = await generateMockupsAction(url, featureText[i]?.headline ?? "", featureText[i]?.subline ?? "");
        if (res.ok) setGenerated((g) => ({ ...g, [i]: [...(g[i] ?? []), ...res.mockups] }));
        else setAiError(res.error);
      }
    } finally {
      setProcessing((p) => {
        const next = { ...p };
        delete next[i];
        return next;
      });
    }
  }
  const [specs, setSpecs] = useState<Spec[]>(
    Object.entries((product?.specs ?? {}) as Record<string, string>).map(([key, value]) => ({ key, value }))
  );

  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
  const label = "block text-xs font-bold mb-1";

  return (
    <form action={action} className="space-y-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(variants.filter((v) => v.name.trim()).map((v) => ({ id: v.id, name: v.name, sku: v.sku, price: v.price ? Number(v.price) : null, stock: Number(v.stock) || 0, isActive: v.isActive })))} />
      <input type="hidden" name="images" value={JSON.stringify(images.filter((i) => i.url.trim()))} />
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
          <div className="flex items-center gap-3">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleUpload} />
            <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="text-xs font-bold text-brand-red disabled:opacity-50">
              {uploading ? "Uploading…" : "Upload Image"}
            </button>
            <button type="button" onClick={() => setImages([...images, { url: "", hl: false }])} className="text-xs font-bold text-brand-red">+ Add Image URL</button>
          </div>
        </div>
        <p className="text-[11px] text-gray-500">First image is the main image. Tick <strong>Highlight</strong> to show a card in the product&apos;s feature strip. Uploaded images can be AI-processed locally.</p>
        {aiError && <p className="text-xs font-bold text-brand-red bg-red-50 border border-red-200 rounded-xl px-3 py-2">{aiError}</p>}
        {images.map((img, i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-gray-400 w-6">{i + 1}.</span>
              {img.url && (
                <img
                  src={img.url}
                  alt=""
                  onLoad={() => setUrlErrors((e) => { const n = { ...e }; if (n[i] === "Preview failed to load") delete n[i]; return n; })}
                  onError={() => setUrlErrors((e) => ({ ...e, [i]: "Preview failed to load" }))}
                  className={`w-12 h-12 rounded-lg object-cover border bg-brand-surface ${urlErrors[i] ? "border-brand-red" : "border-brand-border"}`}
                />
              )}
              <div className="flex-1">
                <input
                  value={img.url}
                  onChange={(e) => setImages(images.map((u, j) => (j === i ? { ...u, url: e.target.value } : u)))}
                  onPaste={() => setTimeout(() => ingestRemoteUrl(i), 0)}
                  onBlur={() => ingestRemoteUrl(i)}
                  placeholder="https://... or /uploads/..."
                  className={input}
                />
                {ingesting[i] && <p className="text-[10px] font-bold text-gray-500 mt-1">Importing image…</p>}
                {urlErrors[i] && <p className="text-[10px] font-bold text-brand-red mt-1">{urlErrors[i]} — use a direct image link or upload a file.</p>}
              </div>
              <label className="flex items-center gap-1.5 text-[10px] font-bold text-gray-600 whitespace-nowrap" title="Show in the product feature strip">
                <input type="checkbox" checked={img.hl} onChange={(e) => setImages(images.map((u, j) => (j === i ? { ...u, hl: e.target.checked } : u)))} className="accent-brand-red" />
                Highlight
              </label>
              <button type="button" onClick={() => { setImages(images.filter((_, j) => j !== i)); setGenerated((g) => { const n = { ...g }; delete n[i]; return n; }); }} className="text-brand-red text-xs font-bold px-2">✕</button>
            </div>
            {img.url.startsWith("/uploads/") && (
              <div className="flex items-center gap-2 pl-9 flex-wrap">
                <button type="button" disabled={!!processing[i]} onClick={() => processImage(i, "bg")} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-brand-graphite text-white disabled:opacity-50">
                  {processing[i] === "bg" ? "Removing BG…" : "Remove BG (AI)"}
                </button>
                <input
                  value={featureText[i]?.headline ?? ""}
                  onChange={(e) => setFeatureText((f) => ({ ...f, [i]: { headline: e.target.value, subline: f[i]?.subline ?? "" } }))}
                  placeholder="Card headline (e.g. Smart Digital Display)"
                  className="w-44 px-2.5 py-1 bg-brand-surface border border-brand-border rounded-lg text-[11px]"
                />
                <input
                  value={featureText[i]?.subline ?? ""}
                  onChange={(e) => setFeatureText((f) => ({ ...f, [i]: { headline: f[i]?.headline ?? "", subline: e.target.value } }))}
                  placeholder="Subline (e.g. Front display)"
                  className="w-36 px-2.5 py-1 bg-brand-surface border border-brand-border rounded-lg text-[11px]"
                />
                <button type="button" disabled={!!processing[i]} onClick={() => processImage(i, "mockups")} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-brand-red text-white disabled:opacity-50">
                  {processing[i] === "mockups" ? "Generating…" : "Generate Mockups"}
                </button>
                {processing[i] && <span className="text-[10px] text-gray-500">Cuts out the product, then builds 6 styled images (~10s).</span>}
              </div>
            )}
            {generated[i]?.length > 0 && (
              <div className="flex gap-2 pl-9 flex-wrap">
                {generated[i].map((m) => (
                  <button key={m.url} type="button" title={`Add ${m.style} to gallery`} onClick={() => setImages((prev) => [...prev.filter((u) => u.url.trim()), { url: m.url, hl: m.style.includes("feature") }])} className="group relative">
                    <img src={m.url} alt={m.style} className="w-16 h-16 rounded-lg object-cover border border-brand-border" />
                    <span className="absolute inset-x-0 bottom-0 text-[9px] font-bold text-white bg-black/60 rounded-b-lg py-0.5 capitalize">{m.style.replace(/-/g, " ")} +</span>
                  </button>
                ))}
              </div>
            )}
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
        <button disabled={pending || Object.keys(ingesting).length > 0} className="px-8 py-3.5 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl transition disabled:opacity-60">
          {pending ? "Saving…" : Object.keys(ingesting).length > 0 ? "Importing image…" : product ? "Save Changes" : "Create Product"}
        </button>
        <Link href="/admin/products" className="px-6 py-3.5 bg-white border border-brand-border font-bold text-sm rounded-xl">Cancel</Link>
      </div>
    </form>
  );
}
