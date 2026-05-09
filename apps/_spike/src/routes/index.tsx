import { createFileRoute } from "@tanstack/react-router";
import { type WPPost, wpFetch } from "@wpcrhub/wpcom-rest";

const BLOG_ID = 254412406; // wpcrhub.wordpress.com

export const Route = createFileRoute("/")({
  loader: async () => {
    const posts = await wpFetch<WPPost[]>(
      BLOG_ID,
      "/posts?per_page=1&_fields=id,slug,title,content,modified,status",
    );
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
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <p style={{ color: "#666", fontSize: "0.85rem" }}>
        wpcrhub spike · post id {post.id} · modified {post.modified}
      </p>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <h1 dangerouslySetInnerHTML={{ __html: post.title.rendered }} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <article dangerouslySetInnerHTML={{ __html: post.content.rendered }} />
    </main>
  );
}
