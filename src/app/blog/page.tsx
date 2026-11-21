import Link from "next/link";
import { prisma } from "@/lib/db";

export const metadata = { title: "Blog" };

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: "desc" },
  });
  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="font-display font-extrabold text-3xl mb-8">XSHOP.PK Blog</h1>
      {posts.length === 0 ? (
        <p className="text-sm text-gray-500">No posts yet — check back soon.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-6">
          {posts.map((p) => (
            <Link key={p.id} href={`/blog/${p.slug}`} className="bg-white border border-brand-border rounded-2xl overflow-hidden hover:shadow-card-hover transition">
              {p.image && <div className="aspect-video bg-brand-surface overflow-hidden"><img src={p.image} alt={p.title} className="w-full h-full object-cover" /></div>}
              <div className="p-4">
                <h2 className="font-display font-extrabold">{p.title}</h2>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{p.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
