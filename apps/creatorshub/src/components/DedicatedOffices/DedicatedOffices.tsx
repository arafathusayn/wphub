import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import DedicatedOfficeCard from "./DedicatedOfficeCard";
import type { DedicatedOffice } from "./types";

const CARD_WIDTH_LG = 370;
const CARD_WIDTH_SM = 260;
const GAP = 20;

function getCardWidth() {
  return window.innerWidth >= 1024 ? CARD_WIDTH_LG : CARD_WIDTH_SM;
}

export default function DedicatedOffices({ items }: { items: DedicatedOffice[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [trackPaddingLeft, setTrackPaddingLeft] = useState(24);

  useLayoutEffect(() => {
    function update() {
      if (headingRef.current) {
        setTrackPaddingLeft(headingRef.current.getBoundingClientRect().left);
      }
    }
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  function scroll(dir: "left" | "right") {
    if (!scrollRef.current) return;
    const cardWidth = getCardWidth();
    scrollRef.current.scrollBy({
      left: dir === "right" ? cardWidth + GAP : -(cardWidth + GAP),
      behavior: "smooth",
    });
  }

  return (
    <section
      className="w-full pt-16 pb-8 lg:pt-24 lg:pb-12"
      style={{ backgroundColor: "var(--color-base-100)" }}
    >
      <div className="mx-auto px-6 lg:px-8 mb-8" style={{ maxWidth: "1280px" }}>
        <div className="flex items-end justify-between">
          <div>
            <h2
              ref={headingRef}
              className="text-gray-900 text-[28px] lg:text-[52px] mb-3"
              style={{ fontWeight: 600 }}
            >
              Dedicated Offices
            </h2>
            <p className="text-gray-600" style={{ fontSize: "16px" }}>
              Private and semi-private workspaces at Finlay Square, Nasirabad, Chattogram.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scroll("left")}
              className="w-9 h-9 flex items-center justify-center rounded-full border border-gray-400 hover:border-gray-700 transition-colors"
              aria-label="Previous"
            >
              <ChevronLeft size={18} className="text-gray-700" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              className="w-9 h-9 flex items-center justify-center rounded-full border border-gray-400 hover:border-gray-700 transition-colors"
              aria-label="Next"
            >
              <ChevronRight size={18} className="text-gray-700" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex overflow-x-auto scrollbar-hide"
        style={{
          gap: `${GAP}px`,
          scrollSnapType: "x mandatory",
          paddingLeft: `${trackPaddingLeft}px`,
          scrollPaddingLeft: `${trackPaddingLeft}px`,
        }}
      >
        {items.map((office) => (
          <div key={office.id} className="shrink-0" style={{ scrollSnapAlign: "start" }}>
            <DedicatedOfficeCard {...office} />
          </div>
        ))}
      </div>
    </section>
  );
}
