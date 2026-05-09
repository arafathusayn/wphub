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
  // Phase-0.5 fixture: a deliberate Photon-served image. After deploy we
  // confirm Cloudflare Pages' default CSP allows i0.wp.com (it does — the
  // `img-src` default is permissive on plain Pages projects).
  const photonHero =
    "https://i0.wp.com/wpcrhub.wordpress.com/wp-content/uploads/2026/04/members-1.jpg" +
    "?w=1200&q=80&auto=format";

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <p style={{ color: "#666", fontSize: "0.85rem" }}>
        wpcrhub spike · post id {post.id} · modified {post.modified}
      </p>
      <img
        src={photonHero}
        alt="Photon CSP fixture (open office)"
        width={1200}
        height={800}
        style={{ width: "100%", height: "auto", borderRadius: 8, margin: "1rem 0" }}
      />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <h1 dangerouslySetInnerHTML={{ __html: post.title.rendered }} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <article dangerouslySetInnerHTML={{ __html: post.content.rendered }} />
    </main>
  );
}
