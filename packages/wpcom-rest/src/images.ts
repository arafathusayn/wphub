/**
 * Photon image-CDN helpers.
 *
 * `i0.wp.com` is WordPress.com's free image CDN. It serves any
 * `wp-content/uploads/...` URL with on-the-fly transforms (resize, quality,
 * crop, format negotiation) via query params. Hotlinking through it is
 * faster than the WP origin and gives free AVIF/WebP without a build step.
 */

export interface PhotonOpts {
  /** Output width in pixels. */
  w?: number;
  /** Output height in pixels. */
  h?: number;
  /** JPEG/WebP quality, 0-100. Default unset (Photon picks). */
  q?: number;
  /** Resize behavior. */
  fit?: "cover" | "contain" | "crop";
}

const PHOTON_HOST = "i0.wp.com";
const DEFAULT_SRCSET_WIDTHS: readonly number[] = [400, 800, 1200, 1600] as const;
const DEFAULT_SRCSET_QUALITY = 80;

/**
 * Rewrite a `wp-content/uploads/...` URL to its Photon equivalent with
 * optional transforms. Photon's path scheme is `i0.wp.com/<host>/<path>` —
 * the source host stays in the URL so Photon knows where to fetch from.
 *
 * If the input is already a Photon URL, only the query string is rebuilt.
 * Throws on non-URL input.
 */
export function photon(sourceUrl: string, opts: PhotonOpts = {}): string {
  const u = new URL(sourceUrl);
  const params = new URLSearchParams();
  if (opts.w !== undefined) params.set("w", String(opts.w));
  if (opts.h !== undefined) params.set("h", String(opts.h));
  if (opts.q !== undefined) params.set("quality", String(opts.q));
  if (opts.fit !== undefined) params.set("fit", opts.fit);
  const qs = params.toString();

  // If already on i0/i1/i2.wp.com, preserve the existing path (which already
  // includes the source host) and only swap the query.
  const alreadyPhoton = /^i[0-9]\.wp\.com$/.test(u.host);
  const path = alreadyPhoton ? u.pathname : `/${u.host}${u.pathname}`;
  return `https://${PHOTON_HOST}${path}${qs ? `?${qs}` : ""}`;
}

/**
 * Build a responsive `srcset` string for a single source image at multiple
 * widths via Photon. Use with `<img sizes="...">` for responsive layouts.
 */
export function srcset(
  sourceUrl: string,
  widths: readonly number[] = DEFAULT_SRCSET_WIDTHS,
  q: number = DEFAULT_SRCSET_QUALITY,
): string {
  return widths.map((w) => `${photon(sourceUrl, { w, q })} ${w}w`).join(", ");
}
