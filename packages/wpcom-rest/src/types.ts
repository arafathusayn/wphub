/**
 * Shape types for WP.com /wp/v2 entities.
 *
 * Phase-0 surface: just the fields each app's loaders actually consume.
 * Phase 1 swaps these for Zod-validated runtime schemas covering the full
 * surface (post/page/term/media/user/settings) per PRD §F1.3.
 */

export interface WPRendered {
  rendered: string;
}

export interface WPPost {
  id: number;
  slug: string;
  title: WPRendered;
  content: WPRendered;
  excerpt?: WPRendered;
  modified: string;
  status: string;
  link?: string;
  featured_media?: number;
}

export interface WPSlug {
  slug: string;
}
