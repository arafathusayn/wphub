import type { WPPost } from "@wpcrhub/wpcom-rest";
import { HtmlText } from "./HtmlText";

export interface PostViewProps {
  post: WPPost;
  hero?: { src: string; alt: string };
}

/**
 * Renders a WP post or page. Loaders typically pass `_fields=` projections,
 * so every field is treated as possibly-undefined; defaults keep the layout
 * stable when the loader didn't request a particular field.
 */
export function PostView({ post, hero }: PostViewProps) {
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <p style={{ color: "#666", fontSize: "0.85rem" }}>
        post id {post.id} · /{post.slug} · {post.modified ?? ""}
      </p>
      {hero && (
        <img
          src={hero.src}
          alt={hero.alt}
          style={{ width: "100%", height: "auto", borderRadius: 8, margin: "1rem 0" }}
        />
      )}
      <HtmlText as="h1" html={post.title?.rendered} />
      <HtmlText as="article" html={post.content?.rendered} />
    </main>
  );
}
