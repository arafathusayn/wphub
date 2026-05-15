import { BLOG_ID } from "~/lib/wp.config";

export interface MeetingRoomsData {
  paragraphs: string[];
  image: string;
}

export async function fetchMeetingRooms(): Promise<MeetingRoomsData | null> {
  const res = await fetch(
    `https://public-api.wordpress.com/wp/v2/sites/${BLOG_ID}/pages?slug=meeting-rooms&_embed=wp:featuredmedia`,
  );
  if (!res.ok) return null;
  const pages = await res.json();
  const page = pages[0];
  if (!page) return null;

  const media = page._embedded?.["wp:featuredmedia"]?.[0];
  const image: string = media?.source_url ?? "";

  const paragraphs = extractParagraphs(page.content?.rendered ?? "");

  return { paragraphs, image };
}

function extractParagraphs(html: string): string[] {
  return Array.from(html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g))
    .map((m) =>
      (m[1] ?? "")
        .replace(/<[^>]+>/g, "")
        .replace(/&#8217;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/&nbsp;/g, " ")
        .trim(),
    )
    .filter(Boolean);
}
