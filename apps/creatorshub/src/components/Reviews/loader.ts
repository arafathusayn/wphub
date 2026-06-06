import { PostSchema, TermSchema, type WPClient, type WPPost } from "@wpcrhub/wpcom-rest";
import type { Review } from "./types";

const REVIEW_CATEGORY_SLUG = "review";
const RATING_TAG_PATTERN = /^rating-([1-5])$/;

export async function fetchReviews(wp: WPClient): Promise<Review[]> {
  const cats = await wp.get(
    `/categories?slug=${REVIEW_CATEGORY_SLUG}&_fields=id,slug,name`,
    TermSchema.array(),
  );
  const categoryId = cats[0]?.id;
  if (categoryId === undefined) return [];

  const posts = await wp.get(
    `/posts?categories=${categoryId}&per_page=20&_fields=id,slug,title,content,excerpt,tags,jetpack_featured_media_url`,
    PostSchema.array(),
  );

  const tagIds = Array.from(new Set(posts.flatMap((p) => p.tags ?? [])));
  const ratingByTagId = await fetchRatingMap(wp, tagIds);

  return posts.map((p) => postToReview(p, ratingByTagId));
}

async function fetchRatingMap(wp: WPClient, tagIds: number[]): Promise<Map<number, number>> {
  const map = new Map<number, number>();
  if (tagIds.length === 0) return map;
  const tags = await wp.get(
    `/tags?include=${tagIds.join(",")}&per_page=100&_fields=id,slug,name`,
    TermSchema.array(),
  );
  for (const t of tags) {
    const m = RATING_TAG_PATTERN.exec(t.slug);
    if (m) map.set(t.id, Number(m[1]));
  }
  return map;
}

function postToReview(p: WPPost, ratingByTagId: Map<number, number>): Review {
  const quote = stripHtml(p.content?.rendered ?? "");
  const excerpt = stripHtml(p.excerpt?.rendered ?? "");
  // Only treat excerpt as `role` if the user explicitly wrote one — WP
  // auto-fills the excerpt from the body, so treat that case as "no role".
  const role = excerpt && !quote.startsWith(excerpt) ? excerpt : undefined;
  const mediaUrl = (p as { jetpack_featured_media_url?: unknown }).jetpack_featured_media_url;
  const image = typeof mediaUrl === "string" && mediaUrl.length > 0 ? mediaUrl : undefined;
  let rating: number | undefined;
  for (const tagId of p.tags ?? []) {
    const r = ratingByTagId.get(tagId);
    if (r !== undefined) {
      rating = r;
      break;
    }
  }
  return {
    id: p.id,
    name: p.title?.rendered ?? "",
    quote,
    role,
    image,
    rating,
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .trim();
}
