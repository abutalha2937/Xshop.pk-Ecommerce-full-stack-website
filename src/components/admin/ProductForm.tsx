"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { saveProductAction } from "@/features/admin/products";
import { removeBackgroundAction, generateMockupsAction, ingestImageUrlAction, previewFeatureCardAction } from "@/features/admin/media";
import { isVideoUrl } from "@/lib/utils";
import { Star, X, Sparkles } from "lucide-react";

type Variant = { id?: string; name: string; sku: string; price: string; stock: string; isActive: boolean };
type Spec = { key: string; value: string };

export default function ProductForm({
  product,
  categories,
  brands,
}: {
  product?: {
    id: string; title: string; sku: string | null; barcode: string | null; brandId: string | null; categoryId: string | null;
    shortDesc: string | null; description: string | null; price: number; compareAtPrice: number | null;
    costPrice: number | null; stock: number; status: string; isFeatured: boolean; isBestSeller: boolean;
    isNewArrival: boolean; isOnSale: boolean; warranty: string | null; seoTitle: string | null;
    seoDesc: string | null; specs: unknown;
    variants: { id: string; name: string; sku: string | null; price: number | null; stock: number; isActive: boolean }[];
    images: { url: string; isHighlight?: boolean }[];
    reels?: { video: string; poster: string | null; title: string | null; creator: string | null; city: string | null }[];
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
  const videoRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState<Record<number, string>>({});
  const [generated, setGenerated] = useState<Record<number, { style: string; url: string }[]>>({});
  const [featureText, setFeatureText] = useState<Record<number, { headline: string; subline: string }>>({});
  const [featureOpts, setFeatureOpts] = useState<Record<number, { offsetY: number; scale: number }>>({});
  const [cardPreview, setCardPreview] = useState<Record<number, { url: string; cutoutUrl?: string }>>({});
  const previewTimers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const [aiError, setAiError] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState<Record<string, boolean>>({});
  const [urlErrors, setUrlErrors] = useState<Record<string, string>>({});
  const [urlInput, setUrlInput] = useState("");
  const [aiIndex, setAiIndex] = useState<number | null>(null);
  const [reels, setReels] = useState<{ video: string; poster: string; title: string; creator: string; city: string }[]>(
    (product?.reels ?? []).map((r) => ({
      video: r.video,
      poster: r.poster ?? "",
      title: r.title ?? "",
      creator: r.creator ?? "",
      city: r.city ?? "",
    }))
  );
  const reelVideoRef = useRef<HTMLInputElement>(null);
  const [reelUploading, setReelUploading] = useState(false);

  // Remote URLs get downloaded to /uploads server-side so they always render
  // on the storefront regardless of hotlink rules or dead hosts.
  async function ingestRemoteUrl(value: string) {
    if (!/^https?:\/\//i.test(value)) return;
    if (isVideoUrl(value)) return; // videos stay as direct URLs — too large to mirror
    setIngesting((s) => ({ ...s, [value]: true }));
    try {
      const res = await ingestImageUrlAction(value);
      if (res.ok) {
        setImages((prev) => prev.map((u) => (u.url === value ? { ...u, url: res.url } : u)));
      } else {
        setUrlErrors((e) => ({ ...e, [value]: res.error }));
      }
    } finally {
      setIngesting((s) => { const n = { ...s }; delete n[value]; return n; });
    }
  }
  const imagesRef = useRef(images);
  imagesRef.current = images;

  function addMediaUrl() {
    const value = urlInput.trim();
    if (!value) return;
    setUrlInput("");
    setImages((prev) => [...prev.filter((u) => u.url.trim()), { url: value, hl: false }]);
    void ingestRemoteUrl(value);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setUploading(true);
    setAiError(null);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (data.ok) setImages((prev) => [...prev.filter((u) => u.url.trim()), { url: data.url, hl: false }]);
        else setAiError(data.error ?? "Upload failed");
      }
    } catch {
      setAiError("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleReelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setReelUploading(true);
    setAiError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.ok) setReels((prev) => [...prev.filter((r) => r.video.trim()), { video: data.url, poster: "", title: "", creator: "", city: "" }]);
      else setAiError(data.error ?? "Upload failed");
    } catch {
      setAiError("Upload failed");
    } finally {
      setReelUploading(false);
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
        const o = featureOpts[i] ?? { offsetY: 0, scale: 100 };
        const res = await generateMockupsAction(url, featureText[i]?.headline ?? "", featureText[i]?.subline ?? "", { offsetY: o.offsetY, scale: o.scale / 100 });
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

  // Renders the yellow feature card exactly as it appears on the storefront.
  // First call cuts out the product (~10s); later calls reuse the cached
  // cutout so slider/text tweaks re-render in <1s.
  async function previewCard(i: number) {
    const url = images[i]?.url;
    if (!url) return;
    setProcessing((p) => ({ ...p, [i]: "preview" }));
    setAiError(null);
    try {
      const o = featureOpts[i] ?? { offsetY: 0, scale: 100 };
      const res = await previewFeatureCardAction(url, {
        headline: featureText[i]?.headline ?? "",
        subline: featureText[i]?.subline ?? "",
        offsetY: o.offsetY,
        scale: o.scale / 100,
        cutoutUrl: cardPreview[i]?.cutoutUrl,
      });
      if (res.ok) setCardPreview((p) => ({ ...p, [i]: { url: res.url, cutoutUrl: res.cutoutUrl ?? p[i]?.cutoutUrl } }));
      else setAiError(res.error);
    } finally {
      setProcessing((p) => {
        const next = { ...p };
        delete next[i];
        return next;
      });
    }
  }

  // Auto-refresh the preview while dragging sliders — only after the first
  // preview exists (fast path via cached cutout), debounced.
  function queuePreview(i: number) {
    if (!cardPreview[i]?.cutoutUrl) return;
    clearTimeout(previewTimers.current[i]);
    previewTimers.current[i] = setTimeout(() => previewCard(i), 500);
  }

  function setOpt(i: number, patch: Partial<{ offsetY: number; scale: number }>) {
    setFeatureOpts((f) => ({ ...f, [i]: { offsetY: f[i]?.offsetY ?? 0, scale: f[i]?.scale ?? 100, ...patch } }));
    queuePreview(i);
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
      <input type="hidden" name="reels" value={JSON.stringify(reels.filter((r) => r.video.trim()))} />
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
            <label className={label}>Barcode</label>
            <input name="barcode" defaultValue={product?.barcode ?? ""} className={input} placeholder="UPC / EAN / ISBN" />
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

      {/* Media — compact grid: bulk upload, star = highlight, AI tools behind ✨ */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display font-extrabold">Media</h2>
          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={handleUpload} />
            <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" hidden onChange={handleUpload} />
            <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="h-9 px-3.5 inline-flex items-center justify-center bg-brand-graphite hover:bg-black text-white text-xs font-extrabold rounded-xl transition disabled:opacity-50">
              {uploading ? "Uploading…" : "Upload Images"}
            </button>
            <button type="button" disabled={uploading} onClick={() => videoRef.current?.click()} className="h-9 px-3.5 inline-flex items-center justify-center bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl transition disabled:opacity-50">
              {uploading ? "Uploading…" : "Upload Video"}
            </button>
          </div>
        </div>
        <p className="text-[11px] text-gray-500 leading-relaxed">
          <span className="font-bold text-gray-700">How it works:</span> Upload photos (you can pick many at once). The <span className="font-bold text-gray-700">first photo is the main one</span> customers see.
          Tap <Star className="inline w-3 h-3 -mt-0.5" /> on a photo to feature it on the homepage strip. Tap <Sparkles className="inline w-3 h-3 -mt-0.5" /> on a photo to open the AI tools below.
        </p>
        {aiError && <p className="text-xs font-bold text-brand-red bg-red-50 border border-red-200 rounded-xl px-3 py-2">{aiError}</p>}

        <div className="flex flex-wrap gap-3">
          {images.filter((m) => m.url.trim()).map((img, i) => (
            <div key={img.url + i} className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 bg-brand-surface group ${aiIndex === i ? "border-brand-red" : img.hl ? "border-amber-400" : "border-brand-border"}`}>
              {isVideoUrl(img.url) ? (
                <>
                  <video src={img.url} muted playsInline preload="metadata" className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute bottom-1 left-1 text-[8px] font-extrabold text-white bg-black/60 rounded px-1">VIDEO</span>
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img.url}
                  alt=""
                  onClick={() => { if (img.url.startsWith("/uploads/")) setAiIndex(aiIndex === i ? null : i); }}
                  title={img.url.startsWith("/uploads/") ? "Click for AI tools" : undefined}
                  className={`absolute inset-0 w-full h-full object-cover ${img.url.startsWith("/uploads/") ? "cursor-pointer" : ""} ${aiIndex === i ? "ring-2 ring-inset ring-brand-red" : ""}`}
                />
              )}
              {i === 0 && <span className="absolute top-1 left-1 text-[8px] font-extrabold text-white bg-brand-red rounded px-1">MAIN</span>}
              <div className="absolute top-1 right-1 flex gap-1">
                {!isVideoUrl(img.url) && (
                  <button
                    type="button"
                    title={img.hl ? "Remove highlight" : "Highlight in feature strip"}
                    onClick={() => setImages(images.map((u, j) => (j === i ? { ...u, hl: !u.hl } : u)))}
                    className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${img.hl ? "bg-amber-400 text-white" : "bg-black/45 text-white/80 hover:bg-black/60"}`}
                  >
                    <Star className={`w-3.5 h-3.5 ${img.hl ? "fill-white" : ""}`} />
                  </button>
                )}
                <button
                  type="button"
                  title="Remove"
                  onClick={() => { setImages(images.filter((_, j) => j !== i)); setGenerated((g) => { const n = { ...g }; delete n[i]; return n; }); if (aiIndex === i) setAiIndex(null); }}
                  className="w-6 h-6 rounded-lg bg-black/45 text-white/80 hover:bg-brand-red hover:text-white flex items-center justify-center transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {img.url.startsWith("/uploads/") && !isVideoUrl(img.url) && (
                <button
                  type="button"
                  title="AI tools (remove background / mockups)"
                  onClick={() => setAiIndex(aiIndex === i ? null : i)}
                  className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-black/45 text-white/80 hover:bg-brand-graphite hover:text-white flex items-center justify-center transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="w-20 h-20 rounded-2xl border-2 border-dashed border-brand-border hover:border-brand-red text-gray-400 hover:text-brand-red flex items-center justify-center text-2xl transition disabled:opacity-50"
            title="Add images"
          >
            +
          </button>
        </div>

        <div className="flex gap-2">
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMediaUrl(); } }}
            onPaste={() => setTimeout(addMediaUrl, 0)}
            placeholder="Paste image/video URL then press Enter"
            className={input}
          />
          <button type="button" onClick={addMediaUrl} className="h-9 px-4 shrink-0 self-center inline-flex items-center justify-center bg-brand-surface border border-brand-border hover:border-brand-graphite text-xs font-extrabold rounded-xl transition">Add URL</button>
        </div>
        {Object.values(ingesting).some(Boolean) && <p className="text-[10px] font-bold text-gray-500">Importing image…</p>}
        {Object.entries(urlErrors).map(([k, v]) => (
          <p key={k} className="text-[10px] font-bold text-brand-red">{v} — use a direct image link or upload a file.</p>
        ))}

        {aiIndex !== null && images[aiIndex] && (
          <div className="bg-brand-surface border border-brand-border rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold">AI Photo Tools <span className="font-bold text-gray-400">— working on photo #{aiIndex + 1}</span></p>
              <button type="button" onClick={() => setAiIndex(null)} className="text-[10px] font-bold text-gray-400 hover:text-brand-red">Close ✕</button>
            </div>

            <div className="flex items-start gap-4 flex-wrap">
              {/* Selected image */}
              <div className="shrink-0 space-y-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={images[aiIndex].url} alt="Selected" className="w-28 h-28 rounded-xl object-cover border-2 border-brand-red bg-white" />
                <p className="text-[9px] font-bold text-center text-gray-500">Your photo</p>
              </div>
              {/* Live card preview — exactly how it renders on the product page */}
              {cardPreview[aiIndex] && (
                <div className="shrink-0 space-y-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cardPreview[aiIndex].url} alt="Card preview" className="w-28 h-28 rounded-xl object-cover border-2 border-brand-graphite" />
                  <p className="text-[9px] font-bold text-center text-gray-500">Card preview</p>
                </div>
              )}

              <div className="flex-1 min-w-[260px] space-y-4">
                {/* Step 1 — quick fix */}
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1.5">Step 1 · Quick fix <span className="normal-case font-bold text-gray-400">(optional)</span></p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <button type="button" disabled={!!processing[aiIndex]} onClick={() => processImage(aiIndex, "bg")} className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-brand-graphite text-white disabled:opacity-50">
                      {processing[aiIndex] === "bg" ? "Working…" : "Remove Background"}
                    </button>
                    <p className="text-[10px] text-gray-500">Erases the messy background → clean product photo.</p>
                  </div>
                </div>

                {/* Step 2 — automatic designs */}
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1.5">Step 2 · Automatic designs <span className="normal-case font-bold text-brand-red">(recommended)</span></p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <button type="button" disabled={!!processing[aiIndex]} onClick={() => processImage(aiIndex, "mockups")} className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-brand-red text-white disabled:opacity-50">
                      {processing[aiIndex] === "mockups" ? "Creating designs…" : "Create Design Photos"}
                    </button>
                    <p className="text-[10px] text-gray-500">Makes ready-made styled photos below — pick the ones you like (~10s).</p>
                  </div>
                </div>

                {/* Step 3 — custom feature card */}
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1.5">Step 3 · Custom promo card <span className="normal-case font-bold text-gray-400">(advanced)</span></p>
                  <div className="grid gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        value={featureText[aiIndex]?.headline ?? ""}
                        onChange={(e) => { setFeatureText((f) => ({ ...f, [aiIndex]: { headline: e.target.value, subline: f[aiIndex]?.subline ?? "" } })); queuePreview(aiIndex); }}
                        placeholder='Main text — e.g. "Premium Quality"'
                        className="w-56 px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-[11px]"
                      />
                      <input
                        value={featureText[aiIndex]?.subline ?? ""}
                        onChange={(e) => { setFeatureText((f) => ({ ...f, [aiIndex]: { headline: f[aiIndex]?.headline ?? "", subline: e.target.value } })); queuePreview(aiIndex); }}
                        placeholder='Small text — e.g. "Ready to ship"'
                        className="w-48 px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-[11px]"
                      />
                      <button type="button" disabled={!!processing[aiIndex]} onClick={() => previewCard(aiIndex)} className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-brand-graphite text-white disabled:opacity-50">
                        {processing[aiIndex] === "preview" ? "Building…" : "Preview Card"}
                      </button>
                    </div>
                    <div className="flex items-center gap-5 flex-wrap">
                      <label className="flex items-center gap-2 text-[10px] font-bold text-gray-600">
                        Move product
                        <input
                          type="range" min={-25} max={25} step={1}
                          value={featureOpts[aiIndex]?.offsetY ?? 0}
                          onChange={(e) => setOpt(aiIndex, { offsetY: Number(e.target.value) })}
                          className="w-24 accent-brand-red"
                        />
                        <span className="w-14 text-gray-400">{(featureOpts[aiIndex]?.offsetY ?? 0) === 0 ? "centre" : `${Math.abs(featureOpts[aiIndex]?.offsetY ?? 0)}% ${(featureOpts[aiIndex]?.offsetY ?? 0) < 0 ? "↑ up" : "↓ down"}`}</span>
                      </label>
                      <label className="flex items-center gap-2 text-[10px] font-bold text-gray-600">
                        Product size
                        <input
                          type="range" min={60} max={140} step={5}
                          value={featureOpts[aiIndex]?.scale ?? 100}
                          onChange={(e) => setOpt(aiIndex, { scale: Number(e.target.value) })}
                          className="w-24 accent-brand-red"
                        />
                        <span className="w-9 text-gray-400">{featureOpts[aiIndex]?.scale ?? 100}%</span>
                      </label>
                    </div>
                    {processing[aiIndex] === "preview" && <p className="text-[10px] text-gray-500">{cardPreview[aiIndex]?.cutoutUrl ? "Re-building the card…" : "Preparing the product first (~10s), then the card appears…"}</p>}
                  </div>
                </div>
              </div>
            </div>

            {generated[aiIndex]?.length > 0 && (
              <div className="border-t border-brand-border pt-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1">Your new photos</p>
                <p className="text-[10px] text-gray-500 mb-2">Click any photo — or its <span className="font-bold">Use this</span> button — to add it to the gallery above.</p>
                <div className="flex gap-3 flex-wrap">
                  {generated[aiIndex].map((m) => (
                    <div key={m.url} className="space-y-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.url}
                        alt={m.style}
                        title="Click to use this photo"
                        onClick={() => setImages((prev) => [...prev.filter((u) => u.url.trim()), { url: m.url, hl: m.style.includes("feature") }])}
                        className="w-24 h-24 rounded-lg object-cover border border-brand-border cursor-pointer hover:border-brand-red transition"
                      />
                      <p className="text-[9px] font-bold capitalize text-center text-gray-600">{m.style === "cutout" ? "No background" : m.style.replace(/-/g, " ")}</p>
                      <div className="flex gap-1 justify-center">
                        <button
                          type="button"
                          onClick={() => setImages((prev) => [...prev.filter((u) => u.url.trim()), { url: m.url, hl: m.style.includes("feature") }])}
                          className="px-2 py-0.5 bg-brand-surface border border-brand-border text-[9px] font-extrabold rounded hover:border-brand-red"
                        >Use this</button>
                        {m.style === "cutout" && (
                          <button
                            type="button"
                            onClick={() => setImages((prev) => prev.map((u, j) => (j === aiIndex ? { ...u, url: m.url } : u)))}
                            className="px-2 py-0.5 bg-brand-red text-white text-[9px] font-extrabold rounded"
                          >Swap original</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Review Reels — per-product influencer clips; join the homepage reels row */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold">Review Reels</h2>
          <div className="flex items-center gap-3">
            <input ref={reelVideoRef} type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" hidden onChange={handleReelUpload} />
            <button type="button" disabled={reelUploading} onClick={() => reelVideoRef.current?.click()} className="text-xs font-bold text-brand-red disabled:opacity-50">
              {reelUploading ? "Uploading…" : "Upload Reel Video"}
            </button>
            <button type="button" onClick={() => setReels([...reels, { video: "", poster: "", title: "", creator: "", city: "" }])} className="text-xs font-bold text-brand-red">+ Add Reel</button>
          </div>
        </div>
        <p className="text-[11px] text-gray-500">Influencer/customer review clips for this product — autoplay muted on the product page and join the homepage Influencer Reviews row.</p>
        {reels.map((r, i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2 items-center bg-brand-surface rounded-xl p-3">
            <input value={r.video} onChange={(e) => setReels(reels.map((x, j) => (j === i ? { ...x, video: e.target.value } : x)))} placeholder="Video URL * (/uploads/… or https://…)" className={input} />
            <input value={r.creator} onChange={(e) => setReels(reels.map((x, j) => (j === i ? { ...x, creator: e.target.value } : x)))} placeholder="Creator" className={input} />
            <input value={r.title} onChange={(e) => setReels(reels.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="Title" className={input} />
            <input value={r.poster} onChange={(e) => setReels(reels.map((x, j) => (j === i ? { ...x, poster: e.target.value } : x)))} placeholder="Poster URL" className={input} />
            <button type="button" onClick={() => setReels(reels.filter((_, j) => j !== i))} className="text-brand-red text-xs font-bold px-2">✕</button>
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
