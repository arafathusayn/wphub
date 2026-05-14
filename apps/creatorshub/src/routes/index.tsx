import { createFileRoute } from "@tanstack/react-router";
import Navbar from "~/components/Navbar/Navbar";
import HeroImage from "~/components/Hero/HeroImage";
import HeroSearch from "~/components/Hero/HeroSearch";
import { fetchHero, type HeroData } from "~/components/Hero/loader";
import Reviews from "~/components/Reviews/Reviews";
import { fetchReviews } from "~/components/Reviews/loader";
import type { Review } from "~/components/Reviews/types";
import { wp } from "~/lib/wp";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [hero, reviews] = await Promise.all([fetchHero(), fetchReviews(wp)]);
    return { hero, reviews };
  },
  component: HomePage,
});

function HomePage() {
  const { hero, reviews } = Route.useLoaderData() as { hero: HeroData | null; reviews: Review[] };
  return (
    <main>
      <Navbar />
      {hero && <HeroImage {...hero} />}
      <HeroSearch />
      <Reviews items={reviews} />
    </main>
  );
}
