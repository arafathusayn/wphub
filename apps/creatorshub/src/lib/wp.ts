import { WPClient } from "@wpcrhub/wpcom-rest";
import { BLOG_ID } from "./wp.config.ts";

export const wp = new WPClient({ blogId: BLOG_ID });

export { BLOG_ID };
