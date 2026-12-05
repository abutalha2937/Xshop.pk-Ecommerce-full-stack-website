import { prisma } from "@/lib/db";
import PageForm from "@/components/admin/PageForm";
import FaqManager from "@/components/admin/FaqManager";
import MenuManager from "@/components/admin/MenuManager";
import ReelsManager from "@/components/admin/ReelsManager";
import SectionControls from "@/components/admin/SectionControls";
import BlogManager from "@/components/admin/BlogManager";
import RedirectsManager from "@/components/admin/RedirectsManager";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Content & CMS" };

export default async function AdminContentPage() {
  await requireAdmin("content");
  const [pages, faqs, menuItems, sections, posts, redirects] = await Promise.all([
    prisma.page.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.menuItem.findMany({ orderBy: [{ location: "asc" }, { sortOrder: "asc" }] }),
    prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.blogPost.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.redirect.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="space-y-8 max-w-5xl">
      <h1 className="font-display font-extrabold text-2xl">Content &amp; CMS</h1>

      {/* Homepage sections */}
      <section className="bg-white border border-brand-border rounded-3xl p-6">
        <h2 className="font-display font-extrabold mb-1">Homepage Sections</h2>
        <p className="text-xs text-gray-500 mb-4">Toggle which blocks appear on the storefront homepage — arrows reorder them.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {sections.map((s, i) => (
            <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-brand-surface border border-brand-border">
              <div>
                <p className="text-sm font-extrabold">{s.title}</p>
                <p className="text-[10px] text-gray-400">{s.type} • position {i + 1}</p>
              </div>
              <SectionControls id={s.id} active={s.isActive} first={i === 0} last={i === sections.length - 1} />
            </div>
          ))}
        </div>
      </section>

      {/* Influencer reels */}
      {(() => {
        const reelsSection = sections.find((s) => s.type === "reels");
        if (!reelsSection) return null;
        const reels = ((reelsSection.config as { reels?: unknown[] } | null)?.reels ?? []) as Parameters<typeof ReelsManager>[0]["initialReels"];
        return (
          <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
            <h2 className="font-display font-extrabold">Influencer Review Reels</h2>
            <ReelsManager sectionId={reelsSection.id} initialReels={reels} />
          </section>
        );
      })()}

      {/* Pages */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold">Pages (About, Policies, etc.)</h2>
        <div className="space-y-2">
          {pages.map((p) => (
            <details key={p.id} className="border border-brand-border rounded-xl">
              <summary className="px-4 py-3 text-sm font-bold cursor-pointer flex justify-between">
                {p.title} <span className="text-[10px] text-gray-400">/{p.slug} {p.isPublished ? "• published" : "• draft"}</span>
              </summary>
              <div className="px-4 pb-4"><PageForm page={p} /></div>
            </details>
          ))}
          {pages.length === 0 && <p className="text-sm text-gray-500">No pages yet.</p>}
        </div>
        <details className="border border-dashed border-brand-border rounded-xl">
          <summary className="px-4 py-3 text-sm font-bold cursor-pointer text-brand-red">+ New Page</summary>
          <div className="px-4 pb-4"><PageForm /></div>
        </details>
      </section>

      {/* FAQs */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold">FAQ</h2>
        <FaqManager faqs={faqs} />
      </section>

      {/* Blog posts */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold">Blog Posts</h2>
        <BlogManager posts={posts} />
      </section>

      {/* Menu items */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold">Navigation Menu</h2>
        <MenuManager items={menuItems} />
      </section>

      {/* SEO redirects */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">SEO Redirects</h2>
          <p className="text-xs text-gray-500">301/302 rules checked when a product, category or page URL isn't found.</p>
        </div>
        <RedirectsManager redirects={redirects} />
      </section>
    </div>
  );
}
