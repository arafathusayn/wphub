import type { z } from "zod";
import {
  WPError,
  WPHttpError,
  WPNetworkError,
  WPNotFoundError,
  WPRateLimitError,
  WPSchemaError,
} from "./errors.ts";

/**
 * Minimal `fetch` shape — anything matching this can be injected.
 * Keeps the client testable (mock fetcher) and runtime-portable (Bun, Node 20+,
 * Workers, browsers). Dependency Inversion in practice.
 */
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export interface WPClientOptions {
  /** Numeric blog_id of the WP.com site. */
  blogId: number;
  /** Override the API base. Defaults to the public WP.com /wp/v2 root. */
  baseUrl?: string;
  /** Inject a fetcher. Defaults to globalThis.fetch. */
  fetch?: Fetcher;
  /** Total attempts on 429/5xx/network. Default 3 (so up to 2 retries). */
  retries?: number;
  /** Base delay (ms) for exponential backoff with jitter. Default 200. */
  retryDelayMs?: number;
}

const DEFAULT_BASE = "https://public-api.wordpress.com/wp/v2";
const DEFAULT_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 200;

/**
 * Anonymous WP.com REST client.
 *
 * Single responsibility: HTTP transport + optional Zod validation against
 * `/wp/v2/sites/{blogId}/...`. Image rewriting, slug enumeration, ledger
 * generation, and caching are separate modules that compose with this one.
 */
export class WPClient {
  readonly blogId: number;

  private readonly baseUrl: string;
  private readonly fetcher: Fetcher;
  private readonly retries: number;
  private readonly retryDelayMs: number;

  constructor(opts: WPClientOptions) {
    this.blogId = opts.blogId;
    this.baseUrl = opts.baseUrl ?? DEFAULT_BASE;
    this.fetcher = opts.fetch ?? defaultFetch;
    this.retries = opts.retries ?? DEFAULT_RETRIES;
    this.retryDelayMs = opts.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  }

  /**
   * GET `/wp/v2/sites/{blogId}{path}`.
   *
   * Two forms:
   *   - `get<T>(path)` — type-asserts the response. No runtime validation.
   *     Pragmatic for cases where the schema isn't worth declaring.
   *   - `get(path, schema)` — validates the response with Zod and returns
   *     the parsed type. Throws `WPSchemaError` on mismatch.
   */
  async get<T>(path: string): Promise<T>;
  async get<S extends z.ZodTypeAny>(path: string, schema: S): Promise<z.infer<S>>;
  async get(path: string, schema?: z.ZodTypeAny): Promise<unknown> {
    const url = this.url(path);
    const res = await this.fetchWithRetry(url);
    const json = await res.json();
    if (!schema) return json;
    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new WPSchemaError(url, parsed.error);
    return parsed.data;
  }

  /** Build a fully-qualified URL for a path under this blog. */
  url(path: string): string {
    const sep = path.startsWith("/") ? "" : "/";
    return `${this.baseUrl}/sites/${this.blogId}${sep}${path}`;
  }

  private async fetchWithRetry(url: string): Promise<Response> {
    let lastError: unknown;

    for (let attempt = 0; attempt < this.retries; attempt++) {
      try {
        const res = await this.fetcher(url, {
          headers: { accept: "application/json" },
        });

        if (res.ok) return res;

        if (res.status === 404) throw new WPNotFoundError(url);

        if (res.status === 429) {
          const ms = parseRetryAfter(res.headers.get("retry-after"));
          if (attempt < this.retries - 1) {
            await delay(ms ?? this.backoffMs(attempt));
            continue;
          }
          throw new WPRateLimitError(url, ms);
        }

        if (res.status >= 500 && attempt < this.retries - 1) {
          await delay(this.backoffMs(attempt));
          continue;
        }

        throw new WPHttpError(res.status, res.statusText, url);
      } catch (err) {
        if (err instanceof WPError) throw err;
        lastError = err;
        if (attempt < this.retries - 1) {
          await delay(this.backoffMs(attempt));
        }
      }
    }

    throw new WPNetworkError(url, lastError);
  }

  private backoffMs(attempt: number): number {
    const base = this.retryDelayMs * 2 ** attempt;
    const jitter = Math.random() * this.retryDelayMs;
    return base + jitter;
  }
}

function defaultFetch(url: string, init?: RequestInit): Promise<Response> {
  return globalThis.fetch(url, init);
}

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  return Number.isFinite(seconds) ? seconds * 1000 : undefined;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
