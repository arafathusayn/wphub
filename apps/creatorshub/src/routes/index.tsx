import { createFileRoute } from "@tanstack/react-router";
import Navbar from "~/components/Navbar/Navbar";
import HeroImage from "~/components/Hero/HeroImage";
import HeroSearch from "~/components/Hero/HeroSearch";
import { fetchHero, type HeroData } from "~/components/Hero/loader";
import DedicatedOffices from "~/components/DedicatedOffices/DedicatedOffices";
import { fetchDedicatedOffices } from "~/components/DedicatedOffices/loader";
import type { DedicatedOffice } from "~/components/DedicatedOffices/types";
import Reviews from "~/components/Reviews/Reviews";
import { fetchReviews } from "~/components/Reviews/loader";
import type { Review } from "~/components/Reviews/types";
import { wp } from "~/lib/wp";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [hero, dedicatedOffices, reviews] = await Promise.all([
      fetchHero(),
      fetchDedicatedOffices(wp),
      fetchReviews(wp),
    ]);
    return { hero, dedicatedOffices, reviews };
  },
  component: HomePage,
});

function HomePage() {
  const { hero, dedicatedOffices, reviews } = Route.useLoaderData() as {
    hero: HeroData | null;
    dedicatedOffices: DedicatedOffice[];
    reviews: Review[];
  };
  return (
    <main>
      <Navbar />
      {hero && <HeroImage {...hero} />}
      <HeroSearch />
      <DedicatedOffices items={dedicatedOffices} />
      <Reviews items={reviews} />
    </main>
  );
}
