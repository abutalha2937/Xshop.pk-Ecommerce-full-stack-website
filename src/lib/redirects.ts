import { prisma } from "@/lib/db";

// Looks up a 301/302 for a path that otherwise would 404 (e.g. renamed slugs).
// Returns the destination, or null. Hit counts are tracked for the admin report.
export async function findRedirect(from: string): Promise<{ to: string; permanent: boolean } | null> {
  const r = await prisma.redirect.findUnique({ where: { from } });
  if (!r) return null;
  prisma.redirect.update({ where: { id: r.id }, data: { hits: { increment: 1 } } }).catch(() => {});
  return { to: r.to, permanent: r.permanent };
}
