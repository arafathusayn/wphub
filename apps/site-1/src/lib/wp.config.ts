/**
 * Plain-constants module — imported by both `vite.config.ts` (esbuild context)
 * and `src/lib/wp.ts` (app/runtime context). Must not import React or any
 * non-constant module so Vite's config compiler stays happy.
 */

export const BLOG_ID = 254412406; // wpcrhub.wordpress.com
