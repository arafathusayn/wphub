import type { EventSpacesData } from "./loader";

export default function EventSpaces({ paragraphs, image }: EventSpacesData) {
  return (
    <section className="w-full" style={{ backgroundColor: "var(--color-base-200)" }}>
      <div className="mx-auto flex flex-col lg:flex-row" style={{ maxWidth: "1280px" }}>
        <div className="lg:w-1/2 px-4 py-6 lg:py-8">
          <img
            src={image}
            alt="Event spaces"
            className="w-full object-cover h-[350px] md:h-[490px] lg:h-[630px]"
          />
        </div>

        <div className="flex flex-col justify-center items-center lg:items-start text-center lg:text-left px-6 lg:px-8 py-12 lg:py-0 lg:w-1/2">
          <h2
            className="mb-6 text-[28px] md:text-[60px]"
            style={{ fontWeight: 600, color: "var(--color-neutral-content)" }}
          >
            Event Spaces
          </h2>

          {paragraphs.map((text) => (
            <p
              key={text}
              className="mb-8 leading-relaxed"
              style={{ fontSize: "16px", fontWeight: 400, color: "var(--color-neutral-content)" }}
            >
              {text}
            </p>
          ))}

          {/* <a
            href="#"
            className="px-6 py-3 rounded-full text-white font-semibold text-sm transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--color-primary)" }}
          >
            Explore spaces
          </a> */}
        </div>
      </div>
    </section>
  );
}
