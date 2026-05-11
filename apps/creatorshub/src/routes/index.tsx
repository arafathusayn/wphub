import { createFileRoute } from "@tanstack/react-router";
import Reviews from "~/components/Reviews/Reviews";
import { fetchReviews } from "~/components/Reviews/loader";
import type { Review } from "~/components/Reviews/types";
import { wp } from "~/lib/wp";

export const Route = createFileRoute("/")({
  loader: async () => ({ reviews: await fetchReviews(wp) }),
  component: HomePage,
});

function HomePage() {
  const { reviews } = Route.useLoaderData() as { reviews: Review[] };
  return (
    <main>
      <Reviews items={reviews} />
    </main>
  );
}
