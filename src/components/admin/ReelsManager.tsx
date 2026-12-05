"use client";

import { useRef, useState, useTransition } from "react";
import { saveReelsConfigAction } from "@/features/admin/crud";

type Reel = {
  id: string;
  creator: string;
  city: string;
  title: string;
  views: string;
  productId: number;
  thumb: string;
  quote: string;
  video?: string;
};

const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
const label = "block text-[9px] font-bold mb-0.5 text-gray-400 uppercase";

function UploadButton({ accept, onDone }: { accept: string; onDone: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            const fd = new FormData();
            fd.append("file", file);
            const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
            const data = await res.json();
            if (data.ok) onDone(data.url);
            else alert(data.error ?? "Upload failed");
          } catch {
            alert("Upload failed");
          } finally {
            setBusy(false);
          }
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => ref.current?.click()}
        className="text-[10px] font-bold text-brand-red disabled:opacity-50"
      >
        {busy ? "Uploading…" : "Upload"}
      </button>
    </>
  );
}

function ReelRow({ reel, onChange, onRemove }: { reel: Reel; onChange: (r: Reel) => void; onRemove: () => void }) {
  const set = (k: keyof Reel, v: string | number) => onChange({ ...reel, [k]: v });
  return (
    <div className="p-3 rounded-xl bg-brand-surface border border-brand-border space-y-2">
      <div className="flex items-start gap-3">
        <div className="w-16 h-24 rounded-lg overflow-hidden bg-brand-graphite shrink-0 border border-brand-border">
          {reel.video ? (
            <video src={reel.video} muted loop playsInline autoPlay className="w-full h-full object-cover" />
          ) : reel.thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={reel.thumb} alt="" className="w-full h-full object-cover" />
          ) : null}
        </div>
        <div className="flex-1 grid grid-cols-2 gap-2">
          <div>
            <label className={label}>Video URL (mp4/webm)</label>
            <div className="flex gap-1.5 items-center">
              <input value={reel.video ?? ""} onChange={(e) => set("video", e.target.value)} className={input} placeholder="/uploads/reel.mp4" />
              <UploadButton accept="video/mp4,video/webm,video/quicktime" onDone={(url) => set("video", url)} />
            </div>
          </div>
          <div>
            <label className={label}>Poster Image</label>
            <div className="flex gap-1.5 items-center">
              <input value={reel.thumb} onChange={(e) => set("thumb", e.target.value)} className={input} placeholder="/uploads/poster.jpg" />
              <UploadButton accept="image/jpeg,image/png,image/webp" onDone={(url) => set("thumb", url)} />
            </div>
          </div>
          <div><label className={label}>Creator</label><input value={reel.creator} onChange={(e) => set("creator", e.target.value)} className={input} placeholder="@handle" /></div>
          <div><label className={label}>City</label><input value={reel.city} onChange={(e) => set("city", e.target.value)} className={input} /></div>
          <div><label className={label}>Title</label><input value={reel.title} onChange={(e) => set("title", e.target.value)} className={input} /></div>
          <div><label className={label}>Views label</label><input value={reel.views} onChange={(e) => set("views", e.target.value)} className={input} placeholder="148K views" /></div>
          <div className="col-span-2"><label className={label}>Quote</label><input value={reel.quote} onChange={(e) => set("quote", e.target.value)} className={input} /></div>
        </div>
        <button type="button" onClick={onRemove} aria-label="Remove reel" className="text-red-500 font-bold text-sm px-1">✕</button>
      </div>
    </div>
  );
}

export default function ReelsManager({ sectionId, initialReels }: { sectionId: string; initialReels: Reel[] }) {
  const [reels, setReels] = useState<Reel[]>(initialReels);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () => {
    startTransition(async () => {
      const res = await saveReelsConfigAction(sectionId, reels);
      setMsg(res.ok ? "Saved!" : res.error ?? "Save failed");
      setTimeout(() => setMsg(null), 2500);
    });
  };

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-gray-500">
        Reels with a <strong>Video URL</strong> play muted on loop on the homepage and product pages — tap unmutes them. Reels without a video show their poster only.
      </p>
      {reels.map((r, i) => (
        <ReelRow
          key={r.id + i}
          reel={r}
          onChange={(nr) => setReels((prev) => prev.map((p, j) => (j === i ? nr : p)))}
          onRemove={() => setReels((prev) => prev.filter((_, j) => j !== i))}
        />
      ))}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => setReels((prev) => [...prev, { id: `reel-${Date.now()}`, creator: "", city: "", title: "", views: "", productId: 0, thumb: "", quote: "", video: "" }])}
          className="text-xs font-bold text-brand-red"
        >
          + Add Reel
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={save}
          className="px-5 py-2 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-lg transition disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save Reels"}
        </button>
        {msg && <span className="text-[11px] font-bold text-emerald-600">{msg}</span>}
      </div>
    </div>
  );
}
