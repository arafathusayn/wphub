import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import ReviewCard from "./ReviewCard";
import type { Review } from "./types";

// Embla needs at least 3 slides to build a seamless loop (clones on both
// sides), so the carousel only runs at 3+ reviews; 0/1/2 get static layouts.
// At 3-4 reviews we shrink cards-per-view per breakpoint = clamp(count - 2, 1,
// designMax) so the loop keeps a safe margin and never silently disables —
// which is what broke the carousel when reviews dropped below 5.
// Classes are full literal strings so Tailwind's JIT actually generates them.
const BASIS_FULL = "basis-[85%] md:basis-[48%] lg:basis-[33.333%]"; // 5+ reviews — unchanged
const BASIS_BY_COUNT: Record<number, string> = {
  3: "basis-[85%] md:basis-[85%] lg:basis-[85%]",
  4: "basis-[85%] md:basis-[48%] lg:basis-[48%]",
};

const SECTION_CLASS = "w-full py-16 lg:py-24";
const SECTION_STYLE = { backgroundColor: "var(--color-base-100)" };

function Heading() {
  return (
    <div className="text-center mb-12">
      <h2 className="text-gray-900 text-[28px] lg:text-[52px] mb-3" style={{ fontWeight: 600 }}>
        What our members say
      </h2>
      <p className="text-gray-600" style={{ fontSize: "16px" }}>
        Real stories from creators building at Creators Hub.
      </p>
    </div>
  );
}

export default function Reviews({ items }: { items: Review[] }) {
  const count = items.length;
  const canLoop = count >= 3;
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: canLoop, align: "start" },
    canLoop ? [Autoplay({ delay: 6000, stopOnInteraction: true, stopOnMouseEnter: true })] : [],
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((i: number) => emblaApi?.scrollTo(i), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    onSelect();
  }, [emblaApi]);

  // No reviews: hide the whole section (heading included).
  if (count === 0) return null;

  // Single review: a static, centered card — nothing to loop or scroll.
  if (count === 1 && items[0]) {
    return (
      <section className={SECTION_CLASS} style={SECTION_STYLE}>
        <div className="mx-auto px-6 lg:px-8" style={{ maxWidth: "1280px" }}>
          <Heading />
          <div className="max-w-md mx-auto">
            <ReviewCard {...items[0]} />
          </div>
        </div>
      </section>
    );
  }

  // Two reviews: static side-by-side pair — too few for a seamless loop.
  if (count === 2) {
    return (
      <section className={SECTION_CLASS} style={SECTION_STYLE}>
        <div className="mx-auto px-6 lg:px-8" style={{ maxWidth: "1280px" }}>
          <Heading />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {items.map((review) => (
              <ReviewCard key={review.id} {...review} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const basis = count >= 5 ? BASIS_FULL : BASIS_BY_COUNT[count];
  const showArrows = canLoop;
  const showDots = scrollSnaps.length > 1;

  return (
    <section className={SECTION_CLASS} style={SECTION_STYLE}>
      <div className="mx-auto px-6 lg:px-8" style={{ maxWidth: "1280px" }}>
        <Heading />

        <div className="relative">
          {showArrows && (
            <button
              type="button"
              aria-label="Previous review"
              onClick={scrollPrev}
              className="hidden lg:flex absolute -left-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white shadow-md items-center justify-center transition-opacity hover:opacity-70"
            >
              <ChevronLeft size={20} className="text-gray-700" />
            </button>
          )}

          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex -ml-6">
              {items.map((review) => (
                <div key={review.id} className={`shrink-0 ${basis} pl-6`}>
                  <div className="h-full">
                    <ReviewCard {...review} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {showArrows && (
            <button
              type="button"
              aria-label="Next review"
              onClick={scrollNext}
              className="hidden lg:flex absolute -right-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white shadow-md items-center justify-center transition-opacity hover:opacity-70"
            >
              <ChevronRight size={20} className="text-gray-700" />
            </button>
          )}
        </div>

        {showDots && (
          <div className="flex justify-center items-center gap-2 mt-8">
            {scrollSnaps.map((snap, i) => (
              <button
                key={snap}
                type="button"
                aria-label={`Go to review ${i + 1}`}
                onClick={() => scrollTo(i)}
                className={`rounded-full transition-all ${
                  i === selectedIndex
                    ? "w-6 h-2 bg-gray-800"
                    : "w-2 h-2 bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
