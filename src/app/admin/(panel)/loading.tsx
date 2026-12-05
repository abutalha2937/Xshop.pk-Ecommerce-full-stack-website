export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-56 bg-brand-surface rounded-xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-white border border-brand-border rounded-2xl" />
        ))}
      </div>
      <div className="h-96 bg-white border border-brand-border rounded-3xl" />
    </div>
  );
}
