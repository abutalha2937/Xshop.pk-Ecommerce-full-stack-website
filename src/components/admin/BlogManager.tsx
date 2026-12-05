"use client";

import MediaInput from "@/components/admin/MediaInput";

import { useActionState, useState } from "react";
import { saveBlogPostAction, deleteBlogPostAction } from "@/features/admin/crud";

type Post = { id: string; title: string; slug: string; excerpt: string | null; content: string | null; image: string | null; tags: string | null; isPublished: boolean };

const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
const label = "block text-[9px] font-bold mb-0.5 text-gray-400 uppercase";

function PostForm({ post, onDone }: { post?: Post; onDone?: () => void }) {
  const [state, action, pending] = useActionState(saveBlogPostAction, null);
  return (
    <form action={action} className="p-3 rounded-xl bg-brand-surface border border-brand-border space-y-2">
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="grid grid-cols-2 gap-2">
        <div><label className={label}>Title *</label><input name="title" required defaultValue={post?.title} className={input} /></div>
        <div><label className={label}>Image</label><MediaInput name="image" defaultValue={post?.image} /></div>
      </div>
      <div><label className={label}>Excerpt</label><input name="excerpt" defaultValue={post?.excerpt ?? ""} className={input} /></div>
      <div><label className={label}>Content (HTML allowed)</label><textarea name="content" rows={6} defaultValue={post?.content ?? ""} className={input} /></div>
      <div><label className={label}>Tags (comma separated)</label><input name="tags" defaultValue={post?.tags ?? ""} className={input} /></div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" name="isPublished" defaultChecked={post?.isPublished ?? false} className="accent-brand-red" /> Published</label>
        <button disabled={pending} className="px-4 py-1.5 bg-brand-red text-white text-[10px] font-extrabold rounded-lg">{pending ? "…" : post ? "Save" : "Create Post"}</button>
        {onDone && <button type="button" onClick={onDone} className="text-[10px] font-bold text-gray-500">Cancel</button>}
      </div>
      {state && !state.ok && <p className="text-[11px] font-bold text-brand-red">{state.error}</p>}
    </form>
  );
}

export default function BlogManager({ posts }: { posts: Post[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  return (
    <div className="space-y-2">
      {posts.map((p) =>
        editingId === p.id ? (
          <PostForm key={p.id} post={p} onDone={() => setEditingId(null)} />
        ) : (
          <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-brand-surface border border-brand-border">
            <div className="text-xs">
              <span className="font-extrabold">{p.title}</span>{" "}
              <span className="text-[10px] text-gray-400">/{p.slug} {p.isPublished ? "• published" : "• draft"}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditingId(p.id)} className="text-[11px] font-bold text-brand-red">Edit</button>
              <button onClick={() => { if (confirm("Delete post?")) deleteBlogPostAction(p.id); }} className="text-[11px] font-bold text-red-500">✕</button>
            </div>
          </div>
        )
      )}
      {showNew ? (
        <PostForm onDone={() => setShowNew(false)} />
      ) : (
        <button onClick={() => setShowNew(true)} className="text-xs font-bold text-brand-red">+ New Blog Post</button>
      )}
    </div>
  );
}
