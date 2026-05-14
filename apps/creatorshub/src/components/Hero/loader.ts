import { BLOG_ID } from "~/lib/wp.config";

export interface HeroData {
  src: string;
  alt: string;
}

export async function fetchHero(): Promise<HeroData | null> {
  const res = await fetch(
    `https://public-api.wordpress.com/wp/v2/sites/${BLOG_ID}/pages?slug=home&_embed=wp:featuredmedia`,
  );
  if (!res.ok) return null;
  const pages = await res.json();
  const page = pages[0];
  if (!page) return null;

  const media = page._embedded?.["wp:featuredmedia"]?.[0];
  const src: string = media?.source_url ?? "";
  const alt: string = media?.alt_text || page.title?.rendered || "Hero image";

  if (!src) return null;
  return { src, alt };
}
