// BEME-style product highlights strip.
// - Mobile: 4 full-width cards stacked vertically — scroll down to see each
// - Desktop: 4 cards in a row, near full-bleed width
// - Static cards with a gentle hover zoom (eases back out — no looping
//   animation, so the strip stays calm while browsing).
import Image from "next/image";

export default function FeatureStrip({ images, title }: { images: string[]; title: string }) {
  if (images.length === 0) return null;

  return (
    <section className="mt-8">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        {images.map((src, i) => (
          <div
            key={src}
            className="group relative w-full overflow-hidden rounded-2xl border border-brand-border bg-brand-surface animate-fadeup transition-shadow duration-300 hover:shadow-xl"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <div className="relative aspect-square">
              <Image
                src={src}
                alt={`${title} — highlight ${i + 1}`}
                fill
                sizes="(max-width: 768px) 90vw, 25vw"
                quality={85}
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
