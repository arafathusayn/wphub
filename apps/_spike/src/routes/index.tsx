import { createFileRoute } from "@tanstack/react-router";
import { photon, type WPPost } from "@wpcrhub/wpcom-rest";
import { PostView } from "~/components/PostView";
import { wp } from "~/lib/wp";

const POST_FIELDS = "id,slug,title,content,modified,status";
const HERO_SOURCE = "https://wpcrhub.wordpress.com/wp-content/uploads/2026/04/members-1.jpg";

export const Route = createFileRoute("/")({
  loader: async () => {
    const posts = await wp.get<WPPost[]>(`/posts?per_page=1&_fields=${POST_FIELDS}`);
    return { post: posts[0] };
  },
  component: SpikeHome,
});

function SpikeHome() {
  const { post } = Route.useLoaderData();
  if (!post) {
    return (
      <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
        <h1>wpcrhub spike</h1>
        <p>No posts on the source blog yet.</p>
      </main>
    );
  }
  return (
    <PostView
      post={post}
      hero={{
        src: photon(HERO_SOURCE, { w: 1200, q: 80 }),
        alt: "Photon CSP fixture (open office)",
      }}
    />
  );
}
