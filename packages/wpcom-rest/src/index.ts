/**
 * @wpcrhub/wpcom-rest — local-only workspace package.
 *
 * Phase-0 stub: just enough to prove the workspace dep wiring and to fetch
 * one post from a real WP.com site. The full surface (schemas, photon, cache,
 * vite-plugin, redirects) lands in Phase 1 per PRD §F1.
 */

export type WPPost = {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
  modified: string;
  status: string;
};

export type WPFetchOpts = {
  /** Override the API base. Defaults to public WP.com REST. */
  baseUrl?: string;
};

const DEFAULT_BASE = "https://public-api.wordpress.com/wp/v2";

/**
 * Anonymous public fetch against the WP.com REST API.
 * Phase-0 form: no schema validation, no cache, no retry. Phase-1 expands.
 */
export async function wpFetch<T>(blogId: number, path: string, opts: WPFetchOpts = {}): Promise<T> {
  const base = opts.baseUrl ?? DEFAULT_BASE;
  const url = `${base}/sites/${blogId}${path}`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`WP.com REST ${res.status} ${res.statusText} for ${url}`);
  }
  return (await res.json()) as T;
}
