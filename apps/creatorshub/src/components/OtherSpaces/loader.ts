import { PostSchema, TermSchema, type WPClient, type WPPost } from "@wpcrhub/wpcom-rest";
import type { OtherSpace } from "./types";

const CATEGORY_SLUG = "other-space";

export async function fetchOtherSpaces(wp: WPClient): Promise<OtherSpace[]> {
  const cats = await wp.get(
    `/categories?slug=${CATEGORY_SLUG}&_fields=id,slug,name`,
    TermSchema.array(),
  );
  const categoryId = cats[0]?.id;
  if (categoryId === undefined) return [];

  const posts = await wp.get(
    `/posts?categories=${categoryId}&per_page=20&_fields=id,slug,title,content,excerpt,jetpack_featured_media_url`,
    PostSchema.array(),
  );

  return posts.map(postToOtherSpace);
}

function postToOtherSpace(p: WPPost): OtherSpace {
  const mediaUrl = (p as { jetpack_featured_media_url?: unknown }).jetpack_featured_media_url;
  const image = typeof mediaUrl === "string" && mediaUrl.length > 0 ? mediaUrl : "";

  return {
    id: p.id,
    name: p.title?.rendered ?? "",
    description: stripHtml(p.content?.rendered ?? ""),
    fromPrice: stripHtml(p.excerpt?.rendered ?? ""),
    image,
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}
