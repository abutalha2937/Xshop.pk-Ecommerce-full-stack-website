export default function Loading() {
  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-pulse">
      <div className="h-3 w-40 bg-brand-surface rounded mb-3" />
      <div className="h-8 w-72 bg-brand-surface rounded-xl mb-8" />
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="bg-white border border-brand-border rounded-2xl overflow-hidden">
            <div className="aspect-square bg-brand-surface" />
            <div className="p-4 space-y-2">
              <div className="h-3 w-24 bg-brand-surface rounded" />
              <div className="h-4 w-full bg-brand-surface rounded" />
              <div className="h-5 w-20 bg-brand-surface rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
