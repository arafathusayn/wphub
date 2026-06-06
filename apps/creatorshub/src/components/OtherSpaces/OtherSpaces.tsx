import OtherSpaceCard from "./OtherSpaceCard";
import type { OtherSpace } from "./types";

export default function OtherSpaces({ items }: { items: OtherSpace[] }) {
  return (
    <section
      className="w-full pt-8 pb-16 lg:pt-12 lg:pb-24"
      style={{ backgroundColor: "var(--color-base-100)" }}
    >
      <div className="mx-auto px-6 lg:px-8" style={{ maxWidth: "1280px" }}>
        <h2 className="text-gray-900 text-[28px] lg:text-[52px] mb-3" style={{ fontWeight: 600 }}>
          Other Spaces
        </h2>
        <p className="text-gray-600 mb-12" style={{ fontSize: "16px" }}>
          Flexible options for every need from a single day to a full event.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((space) => (
            <OtherSpaceCard key={space.id} {...space} />
          ))}
        </div>
      </div>
    </section>
  );
}
