import type { MeetingRoomsData } from "./loader";

export default function MeetingRooms({ paragraphs, image }: MeetingRoomsData) {
  return (
    <section className="w-full" style={{ backgroundColor: "var(--color-secondary)" }}>
      <div className="mx-auto flex flex-col lg:flex-row" style={{ maxWidth: "1280px" }}>
        <div className="flex flex-col justify-center items-center lg:items-start text-center lg:text-left px-6 lg:px-8 py-12 lg:py-0 lg:w-1/2">
          <h2
            className="text-[#1a1a1a] mb-6 text-[28px] md:text-[60px]"
            style={{ fontWeight: 600 }}
          >
            Meeting Rooms
          </h2>

          {paragraphs.map((text) => (
            <p
              key={text}
              className="text-[#1a1a1a] mb-4 leading-relaxed"
              style={{ fontSize: "16px", fontWeight: 400 }}
            >
              {text}
            </p>
          ))}

          {/* <a
            href="#"
            className="mt-4 px-6 py-3 rounded-full text-white font-semibold text-sm transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--color-primary)" }}
          >
            View Meeting Rooms
          </a> */}
        </div>

        <div className="order-first lg:order-last lg:w-1/2 px-4 py-6 lg:py-8">
          <img
            src={image}
            alt="Meeting room"
            className="w-full object-cover h-[350px] md:h-[490px] lg:h-[630px]"
          />
        </div>
      </div>
    </section>
  );
}
