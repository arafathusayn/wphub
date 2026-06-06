import { PostSchema, TermSchema, type WPClient, type WPPost } from "@wpcrhub/wpcom-rest";
import type { MembershipPlan } from "./types";

const CATEGORY_SLUG = "membership-plan";
const FEATURED_TAG_SLUG = "featured";

export async function fetchMembershipPlans(wp: WPClient): Promise<MembershipPlan[]> {
  const [cats, tags] = await Promise.all([
    wp.get(`/categories?slug=${CATEGORY_SLUG}&_fields=id,slug,name`, TermSchema.array()),
    wp.get(`/tags?slug=${FEATURED_TAG_SLUG}&_fields=id,slug,name`, TermSchema.array()),
  ]);
  const categoryId = cats[0]?.id;
  if (categoryId === undefined) return [];
  const featuredTagId = tags[0]?.id;

  const posts = await wp.get(
    `/posts?categories=${categoryId}&per_page=20&orderby=date&order=desc&_fields=id,slug,title,content,excerpt,tags,jetpack_featured_media_url`,
    PostSchema.array(),
  );

  return posts
    .map((p) => postToPlan(p, featuredTagId))
    .filter((p): p is MembershipPlan => p !== null);
}

function postToPlan(p: WPPost, featuredTagId: number | undefined): MembershipPlan | null {
  const excerpt = stripHtml(p.excerpt?.rendered ?? "");
  const parts = excerpt.split("|").map((s) => s.trim());
  if (parts.length < 4 || parts.some((s) => !s)) {
    console.warn(`[membership-plans] post ${p.id} has malformed excerpt: "${excerpt}"`);
    return null;
  }
  const [monthlyPrice, monthlyHours, quarterlyPrice, quarterlyHours] = parts;

  const features = extractListItems(p.content?.rendered ?? "");
  const mediaUrl = (p as { jetpack_featured_media_url?: unknown }).jetpack_featured_media_url;
  const image = typeof mediaUrl === "string" && mediaUrl.length > 0 ? mediaUrl : "";
  const highlighted = featuredTagId !== undefined && (p.tags ?? []).includes(featuredTagId);

  return {
    id: p.id,
    name: stripHtml(p.title?.rendered ?? ""),
    monthly: { price: monthlyPrice ?? "", hours: monthlyHours ?? "" },
    quarterly: { price: quarterlyPrice ?? "", hours: quarterlyHours ?? "" },
    features,
    highlighted,
    image,
  };
}

function extractListItems(html: string): string[] {
  return Array.from(html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g))
    .map((m) => stripHtml(m[1] ?? ""))
    .filter(Boolean);
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;/g, "'")
    .replace(/&#8377;/g, "৳")
    .trim();
}
