import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import ReviewCard from "./ReviewCard";
import type { Review } from "./types";

export default function Reviews({ items }: { items: Review[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: "start", containScroll: false },
    [Autoplay({ delay: 6000, stopOnInteraction: true, stopOnMouseEnter: true })],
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

  return (
    <section className="w-full py-16 lg:py-24" style={{ backgroundColor: "var(--color-base-100)" }}>
      <div className="mx-auto px-6 lg:px-8" style={{ maxWidth: "1280px" }}>
        <div className="text-center mb-12">
          <h2 className="text-gray-900 text-[28px] lg:text-[52px] mb-3" style={{ fontWeight: 600 }}>
            What our members say
          </h2>
          <p className="text-gray-600" style={{ fontSize: "16px" }}>
            Real stories from creators building at Creators Hub.
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label="Previous review"
            onClick={scrollPrev}
            className="hidden lg:flex absolute -left-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white shadow-md items-center justify-center transition-opacity hover:opacity-70"
          >
            <ChevronLeft size={20} className="text-gray-700" />
          </button>

          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex -ml-6">
              {items.map((review) => (
                <div
                  key={review.id}
                  className="shrink-0 basis-[85%] md:basis-[48%] lg:basis-[33.333%] pl-6"
                >
                  <div className="h-full">
                    <ReviewCard {...review} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-label="Next review"
            onClick={scrollNext}
            className="hidden lg:flex absolute -right-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white shadow-md items-center justify-center transition-opacity hover:opacity-70"
          >
            <ChevronRight size={20} className="text-gray-700" />
          </button>
        </div>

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
      </div>
    </section>
  );
}
