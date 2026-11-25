import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  return { title: post?.title ?? "Blog" };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({ where: { slug, isPublished: true } });
  if (!post) notFound();
  return (
    <article className="max-w-3xl mx-auto px-4 py-12">
      {post.image && <img src={post.image} alt={post.title} className="w-full rounded-3xl mb-8 object-cover aspect-video" />}
      <h1 className="font-display font-extrabold text-3xl mb-4">{post.title}</h1>
      <div className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{post.content}</div>
    </article>
  );
}
