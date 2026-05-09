import { WPClient } from "@wpcrhub/wpcom-rest";
import { BLOG_ID } from "./wp.config.ts";

/**
 * Per-app singleton client. Route loaders import { wp } and call wp.get(...).
 * One source of truth for the spike's WP.com origin.
 */
export const wp = new WPClient({ blogId: BLOG_ID });

export { BLOG_ID };
