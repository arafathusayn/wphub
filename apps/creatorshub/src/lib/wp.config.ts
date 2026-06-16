/**
 * WordPress.com blog ID.
 * Overridable at build time via the WPCOM_BLOG_ID env var (local .env or CI variable).
 * Falls back to the committed default when the env var is unset or empty.
 */
const fromEnv = typeof process !== "undefined" ? process.env.WPCOM_BLOG_ID : undefined;
export const BLOG_ID = Number(fromEnv) || 255579105;
