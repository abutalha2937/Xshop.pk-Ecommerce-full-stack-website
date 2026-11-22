import Link from "next/link";
import type { Category } from "@prisma/client";

export default function ShopFilters({
  categories,
  current,
}: {
  categories: Category[];
  current: {
    category?: string;
    min?: number;
    max?: number;
    stock?: boolean;
    sale?: boolean;
    rating?: number;
    sort?: string;
    q?: string;
  };
}) {
  return (
    <form method="get" action="/shop" className="bg-brand-surface border border-brand-border rounded-2xl p-5 space-y-5 lg:sticky lg:top-32">
      {current.q && <input type="hidden" name="q" value={current.q} />}
      {current.sort && <input type="hidden" name="sort" value={current.sort} />}

      <div className="flex items-center justify-between">
        <h3 className="font-extrabold text-sm uppercase tracking-wider">Filters</h3>
        <Link href="/shop" className="text-xs font-bold text-brand-red hover:underline">Reset</Link>
      </div>

      <div>
        <label className="block text-xs font-bold mb-2">Collections</label>
        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer py-1">
            <input type="radio" name="category" value="" defaultChecked={!current.category} className="accent-brand-red" />
            <span className={!current.category ? "text-brand-red font-bold" : "text-gray-700"}>All Products</span>
          </label>
          {categories.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-xs font-semibold cursor-pointer py-1">
              <input type="radio" name="category" value={c.slug} defaultChecked={current.category === c.slug} className="accent-brand-red" />
              <span className={current.category === c.slug ? "text-brand-red font-bold" : "text-gray-700"}>{c.name}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span>Price Range (PKR)</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" name="min" placeholder="Min" defaultValue={current.min} className="w-full px-3 py-2 bg-white border border-brand-border rounded-xl text-xs" />
          <input type="number" name="max" placeholder="Max" defaultValue={current.max} className="w-full px-3 py-2 bg-white border border-brand-border rounded-xl text-xs" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold mb-1.5">Minimum Rating</label>
        <select name="rating" defaultValue={current.rating ?? ""} className="w-full px-3 py-2 bg-white border border-brand-border rounded-xl text-xs font-semibold">
          <option value="">All Ratings</option>
          <option value="4">4★ &amp; Above</option>
          <option value="4.5">4.5★ &amp; Above</option>
          <option value="4.8">4.8★ Top Tier</option>
        </select>
      </div>

      <div className="space-y-2.5 pt-1">
        <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
          <input type="checkbox" name="stock" value="1" defaultChecked={current.stock} className="w-4 h-4 accent-brand-red rounded" />
          <span>In Stock Only</span>
        </label>
        <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
          <input type="checkbox" name="sale" value="1" defaultChecked={current.sale} className="w-4 h-4 accent-brand-red rounded" />
          <span>On Sale Only</span>
        </label>
      </div>

      <button type="submit" className="w-full py-3 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl transition">
        Apply Filters
      </button>
    </form>
  );
}
