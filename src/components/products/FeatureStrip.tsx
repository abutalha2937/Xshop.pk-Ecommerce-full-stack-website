// BEME-style product highlights strip.
// - Mobile: one full-width card at a time, swipe horizontally (scroll-snap)
// - Desktop: 4 cards in a row, near full-bleed width
// - Images keep a continuous slow Ken Burns zoom (animates on touch devices
//   too, where hover doesn't exist) + a quick hover zoom that returns to the
//   starting point — the wrapper/img split keeps the two transforms separate.
export default function FeatureStrip({ images, title }: { images: string[]; title: string }) {
  if (images.length === 0) return null;

  const cols =
    images.length >= 4 ? "md:grid-cols-4"
    : images.length === 3 ? "md:grid-cols-3"
    : images.length === 2 ? "md:grid-cols-2"
    : "md:grid-cols-1";

  return (
    <section className="relative left-1/2 mt-10 w-screen -translate-x-1/2 overflow-hidden px-2 sm:px-4 lg:px-6">
      <div className={`flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar md:grid ${cols} md:overflow-visible md:snap-none`}>
        {images.map((src, i) => (
          <div
            key={src}
            className="group relative w-full shrink-0 snap-center overflow-hidden rounded-2xl border border-brand-border bg-brand-surface animate-fadeup transition-shadow duration-300 hover:shadow-xl md:w-auto"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <div className="transition-transform duration-300 ease-out group-hover:scale-110">
              <img
                src={src}
                alt={`${title} — highlight ${i + 1}`}
                className="w-full aspect-[4/5] object-cover animate-kburns"
                style={{ animationDuration: `${7 + i * 0.8}s` }}
                loading="lazy"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
