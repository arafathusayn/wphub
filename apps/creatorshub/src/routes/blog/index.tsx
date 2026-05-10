import { createFileRoute, Link } from "@tanstack/react-router";
import { PostSchema, type WPPost } from "@wpcrhub/wpcom-rest";
import { HtmlText } from "~/components/HtmlText";
import { wp } from "~/lib/wp";

const POST_FIELDS = "id,slug,title,excerpt,modified";

export const Route = createFileRoute("/blog/")({
  loader: async () => {
    const posts = await wp.get(
      `/posts?per_page=20&status=publish&_fields=${POST_FIELDS}&orderby=modified&order=desc`,
      PostSchema.array(),
    );
    return { posts };
  },
  component: BlogIndex,
});

function BlogIndex() {
  const { posts } = Route.useLoaderData() as { posts: WPPost[] };
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <h1>Journal</h1>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {posts.map((p) => (
          <li key={p.id} style={{ margin: "1.5rem 0" }}>
            <Link to="/blog/$slug" params={{ slug: p.slug }}>
              <HtmlText as="h2" html={p.title?.rendered} style={{ margin: 0 }} />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
