"use client";

import { useRef, useState } from "react";

// URL input + "Upload from device" button + preview. Posts to /api/admin/upload
// (admin-auth, type/size/magic-byte checked) and fills the field with /uploads/<file>.
export default function MediaInput({ name, defaultValue, required, placeholder, accept }: {
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  placeholder?: string;
  accept?: string; // defaults to images; pass "video/*" or "image/*,video/*" for media
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
  const acceptAttr = accept ?? "image/*";
  const showImagePreview = acceptAttr.includes("image") && value && !/\.(mp4|webm|mov|3gp|mkv)$/i.test(value);

  async function upload(file: File) {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.ok) setValue(data.url);
      else alert(data.error ?? "Upload failed");
    } catch {
      alert("Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5 items-center">
        <input
          name={name}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required={required}
          placeholder={placeholder ?? "https://..."}
          className={input}
        />
        <input
          ref={fileRef}
          type="file"
          accept={acceptAttr}
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="px-3.5 py-2.5 bg-brand-ink text-white text-xs font-extrabold rounded-xl whitespace-nowrap disabled:opacity-50"
        >
          {busy ? "Uploading…" : "Upload"}
        </button>
      </div>
      {showImagePreview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-16 w-auto rounded-lg border border-brand-border object-cover" />
      ) : null}
    </div>
  );
}
