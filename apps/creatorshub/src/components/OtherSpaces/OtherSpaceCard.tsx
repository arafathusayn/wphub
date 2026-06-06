import type { OtherSpace } from "./types";

export default function OtherSpaceCard({ name, description, fromPrice, image }: OtherSpace) {
  return (
    <div className="bg-white rounded-2xl overflow-hidden flex flex-col h-[510px]">
      <img
        src={image}
        alt={name}
        className="w-full shrink-0 object-cover"
        style={{ height: "200px" }}
      />

      <div className="flex flex-col flex-1 p-5">
        <h3 className="text-gray-900 text-[20px] lg:text-[26px] mb-2" style={{ fontWeight: 600 }}>
          {name}
        </h3>

        <p className="text-gray-600 leading-relaxed mb-6" style={{ fontSize: "15px" }}>
          {description}
        </p>

        <p className="text-[22px] font-bold mt-auto mb-5" style={{ color: "var(--color-primary)" }}>
          {fromPrice}
        </p>

        <a
          href="#enquire"
          className="w-fit px-5 py-2.5 rounded-full text-white text-sm font-semibold transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--color-primary)" }}
        >
          Enquire
        </a>
      </div>
    </div>
  );
}
