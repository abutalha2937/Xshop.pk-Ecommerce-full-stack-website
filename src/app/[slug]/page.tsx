import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  return { title: page?.seoTitle ?? page?.title ?? "Page", description: page?.seoDesc ?? undefined };
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.page.findFirst({ where: { slug, isPublished: true } });
  if (!page) notFound();
  return (
    <article className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-display font-extrabold text-3xl mb-6">{page.title}</h1>
      <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitize(page.content) }} />
    </article>
  );
}

// Minimal allowlist sanitizer for admin-authored HTML
function sanitize(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "")
    .replace(/javascript:/gi, "");
}
