// BEME-style product highlights strip: square feature cards in a row.
// Pure CSS staggered entrance + Ken Burns zoom — no JS required, so the
// section renders on every device/browser even before hydration.
export default function FeatureStrip({ images, title }: { images: string[]; title: string }) {
  if (images.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {images.map((src, i) => (
          <div
            key={src}
            className="group relative overflow-hidden rounded-2xl border border-brand-border bg-brand-surface animate-fadeup hover:shadow-xl transition-shadow duration-300"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <img
              src={src}
              alt={`${title} — highlight ${i + 1}`}
              className="w-full aspect-square object-cover animate-kburns"
              style={{ animationDuration: `${7 + i * 0.8}s` }}
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
