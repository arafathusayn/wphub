import { createFileRoute, Link } from "@tanstack/react-router";
import { PostSchema, photon, type WPPost } from "@wpcrhub/wpcom-rest";
import { HtmlText } from "~/components/HtmlText";
import { wp } from "~/lib/wp";

const POST_FIELDS = "id,slug,title,excerpt,modified";
const HERO_SOURCE = "https://wpcrhub.wordpress.com/wp-content/uploads/2026/04/members-1.jpg";

export const Route = createFileRoute("/")({
  loader: async () => {
    const posts = await wp.get(
      `/posts?per_page=5&status=publish&_fields=${POST_FIELDS}&orderby=modified&order=desc`,
      PostSchema.array(),
    );
    return { posts };
  },
  component: HomePage,
});

function HomePage() {
  const { posts } = Route.useLoaderData() as { posts: WPPost[] };
  const heroSrc = photon(HERO_SOURCE, { w: 1600, q: 80 });

  return (
    <main style={{ maxWidth: 920, margin: "0 auto", fontFamily: "system-ui" }}>
      <section style={{ padding: "3rem 2rem 2rem" }}>
        <h1 style={{ fontSize: "2.5rem", margin: 0 }}>wpcrhub</h1>
        <p style={{ fontSize: "1.1rem", color: "#444", maxWidth: 600 }}>
          Workspaces for the sharpest hours of your day. Day passes, dedicated desks, and private
          offices for teams that take their work seriously and their coffee even more so.
        </p>
        <div style={{ marginTop: "1rem", display: "flex", gap: "0.75rem" }}>
          <Link
            to="/about"
            style={{
              padding: "0.6rem 1.2rem",
              background: "#111",
              color: "#fff",
              borderRadius: 8,
              textDecoration: "none",
            }}
          >
            About
          </Link>
          <Link
            to="/blog"
            style={{
              padding: "0.6rem 1.2rem",
              border: "1px solid #111",
              color: "#111",
              borderRadius: 8,
              textDecoration: "none",
            }}
          >
            Journal
          </Link>
        </div>
      </section>

      <img
        src={heroSrc}
        alt="Open-plan office"
        style={{ width: "100%", height: "auto", borderRadius: 8 }}
      />

      <section style={{ padding: "2rem" }}>
        <h2 style={{ fontSize: "1.4rem" }}>Latest from the journal</h2>
        <ul style={{ listStyle: "none", padding: 0 }}>
          {posts.map((p) => (
            <li key={p.id} style={{ margin: "1.25rem 0" }}>
              <Link to="/blog/$slug" params={{ slug: p.slug }}>
                <HtmlText html={p.title?.rendered} />
              </Link>
              <span style={{ color: "#888", fontSize: "0.85rem", marginLeft: "0.5rem" }}>
                {p.modified ? new Date(p.modified).toLocaleDateString() : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
