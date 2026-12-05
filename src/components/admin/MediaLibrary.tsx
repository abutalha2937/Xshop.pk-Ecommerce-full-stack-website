"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, Trash2, Link2, Check } from "lucide-react";
import { deleteMediaAssetAction } from "@/features/admin/media";

export function MediaUploader() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();

  return (
    <div>
      <input
        ref={ref} type="file" multiple accept="image/*,video/*" className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          if (!files.length) return;
          setBusy(true); setErr("");
          for (const f of files) {
            const fd = new FormData();
            fd.append("file", f);
            const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
            const j = await r.json().catch(() => ({}));
            if (!j.ok) { setErr(j.error ?? "Upload failed"); break; }
          }
          setBusy(false);
          e.target.value = "";
          router.refresh();
        }}
      />
      <button
        onClick={() => ref.current?.click()}
        disabled={busy}
        className="flex items-center gap-2 px-4 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50"
      >
        <Upload className="w-4 h-4" /> {busy ? "Uploading…" : "Upload files"}
      </button>
      {err && <p className="text-[10px] font-bold text-red-600 mt-1">{err}</p>}
    </div>
  );
}

export function MediaGrid({ assets }: { assets: { id: string; url: string; filename: string; size: string; video: boolean; createdAt: string }[] }) {
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState("");

  const copy = (url: string) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(url);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
      {assets.map((a) => (
        <div key={a.id} className="group relative bg-white border border-brand-border rounded-2xl overflow-hidden">
          <button onClick={() => copy(a.url)} className="block w-full aspect-square bg-brand-surface" title={`${a.filename} — click to copy URL`}>
            {a.video ? (
              <video src={a.url} className="w-full h-full object-cover" muted />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.url} alt={a.filename} className="w-full h-full object-cover" loading="lazy" />
            )}
          </button>
          <div className="p-2">
            <p className="text-[9px] font-bold truncate">{a.filename}</p>
            <p className="text-[8px] text-gray-400">{a.size} · {a.createdAt}</p>
          </div>
          <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition">
            <button onClick={() => copy(a.url)} title="Copy URL" className="p-1.5 bg-white/90 border border-brand-border rounded-lg">
              {copied === a.url ? <Check className="w-3 h-3 text-emerald-600" /> : <Link2 className="w-3 h-3" />}
            </button>
            <button
              onClick={() => { if (confirm(`Delete ${a.filename}? This removes the file.`)) start(async () => { await deleteMediaAssetAction(a.id); }); }}
              disabled={pending}
              title="Delete" className="p-1.5 bg-white/90 border border-red-200 text-red-500 rounded-lg"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
          {copied === a.url && <span className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black text-white text-[9px] font-bold px-2 py-0.5 rounded">URL copied</span>}
        </div>
      ))}
      {assets.length === 0 && <p className="col-span-full text-sm text-gray-400 py-10 text-center">No media yet — upload files above</p>}
    </div>
  );
}
