import SearchCard from "./SearchCard";

export default function HeroSearch() {
  return (
    <section
      className="lg:hidden w-full pt-8 md:pt-0 pb-8 px-4 md:px-6"
      style={{ backgroundColor: "var(--color-base-100)" }}
    >
      {/* Mobile: sits fully in cream section with pt-8 gap above
          Tablet: pulled up ~80% into hero via negative margin */}
      <SearchCard className="relative z-10 md:-mt-[240px]" />
    </section>
  );
}
