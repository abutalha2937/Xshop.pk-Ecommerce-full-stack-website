import { prisma } from "@/lib/db";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import { findRedirect } from "@/lib/redirects";
import { sanitizeHtml } from "@/lib/sanitize";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  return { title: page?.seoTitle ?? page?.title ?? "Page", description: page?.seoDesc ?? undefined };
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.page.findFirst({ where: { slug, isPublished: true } });
  if (!page) {
    const r = await findRedirect(`/${slug}`);
    if (r) r.permanent ? permanentRedirect(r.to) : redirect(r.to);
    notFound();
  }
  return (
    <article className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-display font-extrabold text-3xl mb-6">{page.title}</h1>
      <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.content) }} />
    </article>
  );
}

