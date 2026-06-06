import { PostSchema, TermSchema, type WPClient, type WPPost } from "@wpcrhub/wpcom-rest";

import type { DedicatedOffice } from "./types";

const CATEGORY_SLUG = "dedicated-office";

export async function fetchDedicatedOffices(wp: WPClient): Promise<DedicatedOffice[]> {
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

  return posts.map(postToOffice);
}

function postToOffice(p: WPPost): DedicatedOffice {
  const excerpt = stripHtml(p.excerpt?.rendered ?? "");
  const [shortTerm = "", longTerm = ""] = excerpt.split("|").map((s) => s.trim());

  const mediaUrl = (p as { jetpack_featured_media_url?: unknown }).jetpack_featured_media_url;
  const image = typeof mediaUrl === "string" && mediaUrl.length > 0 ? mediaUrl : "";

  const subtitle = stripHtml(p.content?.rendered ?? "");

  return {
    id: p.id,
    name: p.title?.rendered ?? "",
    subtitle,
    shortTerm,
    longTerm,
    image,
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8377;/g, "৳")
    .trim();
}
