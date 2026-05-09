/**
 * Hand-written Zod schemas for the WP /wp/v2 entities each landing-page
 * site actually consumes. Every schema is **permissive** (`.passthrough()`)
 * about unknown fields — additive WP changes don't break the build, but
 * field removals/retypes do throw `WPSchemaError` so we notice quickly.
 *
 * Phase-1 surface: post, page, term, media, user, settings, slug.
 */

import { z } from "zod";

const Rendered = z.object({ rendered: z.string() }).passthrough();
export const RenderedSchema = Rendered;
export type WPRendered = z.infer<typeof Rendered>;

const PostStatus = z.enum([
  "publish",
  "draft",
  "pending",
  "private",
  "future",
  "trash",
  "auto-draft",
  "inherit",
]);

/**
 * `_fields=` projections return only the requested fields, so every body
 * field is optional in the base schema. Only `id` and `slug` are guaranteed
 * (REST never omits them). Loaders that read e.g. `post.content.rendered`
 * should request `_fields=id,slug,content,...` and rely on TS narrowing.
 */
export const PostSchema = z
  .object({
    id: z.number().int(),
    slug: z.string(),
    status: PostStatus.optional(),
    type: z.string().optional(),
    link: z.string().url().optional(),
    title: Rendered.optional(),
    content: Rendered.optional(),
    excerpt: Rendered.optional(),
    modified: z.string().optional(),
    modified_gmt: z.string().optional(),
    date: z.string().optional(),
    date_gmt: z.string().optional(),
    author: z.number().int().optional(),
    featured_media: z.number().int().optional(),
    categories: z.array(z.number().int()).optional(),
    tags: z.array(z.number().int()).optional(),
  })
  .passthrough();
export type WPPost = z.infer<typeof PostSchema>;

export const PageSchema = PostSchema.extend({
  parent: z.number().int().optional(),
  menu_order: z.number().int().optional(),
}).passthrough();
export type WPPage = z.infer<typeof PageSchema>;

export const TermSchema = z
  .object({
    id: z.number().int(),
    slug: z.string(),
    name: z.string(),
    description: z.string().optional(),
    count: z.number().int().optional(),
    parent: z.number().int().optional(),
    taxonomy: z.string().optional(),
  })
  .passthrough();
export type WPTerm = z.infer<typeof TermSchema>;

export const MediaSchema = z
  .object({
    id: z.number().int(),
    slug: z.string().optional(),
    source_url: z.string().url().optional(),
    mime_type: z.string().optional(),
    media_type: z.string().optional(),
    alt_text: z.string().optional(),
    title: Rendered.optional(),
    caption: Rendered.optional(),
    modified: z.string().optional(),
    media_details: z
      .object({
        width: z.number().int().optional(),
        height: z.number().int().optional(),
        file: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();
export type WPMedia = z.infer<typeof MediaSchema>;

export const UserSchema = z
  .object({
    id: z.number().int(),
    slug: z.string(),
    name: z.string(),
    description: z.string().optional(),
    avatar_urls: z.record(z.string(), z.string().url()).optional(),
    link: z.string().url().optional(),
  })
  .passthrough();
export type WPUser = z.infer<typeof UserSchema>;

export const SettingsSchema = z
  .object({
    title: z.string().optional(),
    description: z.string().optional(),
    url: z.string().url().optional(),
    site_logo: z.number().int().optional(),
    timezone: z.string().optional(),
    language: z.string().optional(),
  })
  .passthrough();
export type WPSettings = z.infer<typeof SettingsSchema>;

/** A `_fields=slug` projection — used by build-time enumeration. */
export const SlugSchema = z.object({ slug: z.string() }).passthrough();
export type WPSlug = z.infer<typeof SlugSchema>;

/** A `_fields=id,slug,status` projection used by the URL ledger. */
export const LedgerEntrySchema = z
  .object({
    id: z.number().int(),
    slug: z.string(),
    status: PostStatus.optional().default("publish"),
  })
  .passthrough();
export type WPLedgerEntry = z.infer<typeof LedgerEntrySchema>;
