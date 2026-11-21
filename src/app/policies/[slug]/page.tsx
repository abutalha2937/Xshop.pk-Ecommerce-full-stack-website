import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug: `policies/${slug}` } });
  return { title: page?.seoTitle ?? page?.title ?? "Policy" };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.page.findFirst({ where: { slug: `policies/${slug}`, isPublished: true } });
  if (!page) notFound();
  return (
    <article className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-display font-extrabold text-3xl mb-6">{page.title}</h1>
      <div className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{page.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}</div>
    </article>
  );
}
