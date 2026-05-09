import type { WPPost } from "@wpcrhub/wpcom-rest";

export interface PostViewProps {
  post: WPPost;
  hero?: { src: string; alt: string };
}

/**
 * Single component responsible for rendering a WPPost. Used by both the
 * homepage and the dynamic /p/$slug route — DRY, single source of layout.
 */
export function PostView({ post, hero }: PostViewProps) {
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <p style={{ color: "#666", fontSize: "0.85rem" }}>
        post id {post.id} · /p/{post.slug} · modified {post.modified}
      </p>
      {hero && (
        <img
          src={hero.src}
          alt={hero.alt}
          style={{ width: "100%", height: "auto", borderRadius: 8, margin: "1rem 0" }}
        />
      )}
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <h1 dangerouslySetInnerHTML={{ __html: post.title.rendered }} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Gutenberg HTML rendered at build time, no user input. */}
      <article dangerouslySetInnerHTML={{ __html: post.content.rendered }} />
    </main>
  );
}
