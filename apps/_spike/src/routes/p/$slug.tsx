import { createFileRoute, notFound } from "@tanstack/react-router";
import { type WPPost, wpFetch } from "@wpcrhub/wpcom-rest";

const BLOG_ID = 254412406;

export const Route = createFileRoute("/p/$slug")({
  loader: async ({ params }) => {
    const posts = await wpFetch<WPPost[]>(
      BLOG_ID,
      `/posts?slug=${encodeURIComponent(params.slug)}&_fields=id,slug,title,content,modified,status`,
    );
    const post = posts[0];
    if (!post) throw notFound();
    return { post };
  },
  component: PostPage,
});

function PostPage() {
  const { post } = Route.useLoaderData();
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <p style={{ color: "#666", fontSize: "0.85rem" }}>
        /p/{post.slug} · id {post.id} · modified {post.modified}
      </p>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <h1 dangerouslySetInnerHTML={{ __html: post.title.rendered }} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <article dangerouslySetInnerHTML={{ __html: post.content.rendered }} />
    </main>
  );
}
