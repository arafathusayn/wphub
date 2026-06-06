import type { HeroData } from "./loader";
import SearchCard from "./SearchCard";

export default function HeroImage({ src, alt }: HeroData) {
  return (
    <section className="relative z-0 w-full h-[400px] md:h-[800px] lg:h-[800px] overflow-hidden">
      <img src={src} alt={alt} className="h-full w-full object-cover object-center" />
      <div className="absolute inset-0 bg-black/40" />

      <div className="absolute top-[140px] md:top-[180px] lg:top-[200px] left-0 right-0 px-6 lg:px-8">
        <div className="w-full mx-auto lg:pl-16" style={{ maxWidth: "1280px" }}>
          <h1 className="text-white font-black leading-tight max-w-xs md:max-w-lg lg:max-w-xl text-[35px] md:text-[60px]">
            <span className="md:hidden">
              Spaces To Start
              <br />
              Room to Grow.
            </span>
            <span className="hidden md:inline">
              Spaces To Start
              <br />
              Room to Grow.
            </span>
          </h1>

          {/* <a
            href="#"
            className="mt-4 lg:mt-6 inline-flex items-center self-start px-4 py-2 lg:px-6 lg:py-3 rounded-full font-semibold text-white transition-opacity hover:opacity-90 text-[13px] lg:text-[16px]"
            style={{ backgroundColor: "var(--color-primary)" }}
          >
            Explore Location
          </a> */}
        </div>
      </div>

      <div className="hidden lg:block absolute bottom-16 left-0 right-0 px-8">
        <SearchCard />
      </div>
    </section>
  );
}
