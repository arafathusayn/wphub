/**
 * Typed error hierarchy for WP REST failures.
 *
 * Callers branch with `instanceof` to recover from specific cases (404 →
 * route notFound, 429 → backoff, schema mismatch → log + degrade) without
 * parsing error messages. Plain HTTP failures land as `WPHttpError`;
 * transport failures (DNS, TLS, abort) land as `WPNetworkError`; runtime
 * Zod validation failures land as `WPSchemaError`.
 */

import type { ZodError } from "zod";

export class WPError extends Error {
  readonly url: string;
  readonly cause?: unknown;

  constructor(message: string, url: string, cause?: unknown) {
    super(message);
    this.name = "WPError";
    this.url = url;
    this.cause = cause;
  }
}

export class WPHttpError extends WPError {
  readonly status: number;
  readonly statusText: string;

  constructor(status: number, statusText: string, url: string) {
    super(`WP REST HTTP ${status} ${statusText} for ${url}`, url);
    this.name = "WPHttpError";
    this.status = status;
    this.statusText = statusText;
  }
}

export class WPNotFoundError extends WPHttpError {
  constructor(url: string) {
    super(404, "Not Found", url);
    this.name = "WPNotFoundError";
  }
}

export class WPRateLimitError extends WPHttpError {
  /** Server-suggested wait in ms, parsed from the Retry-After header if present. */
  readonly retryAfterMs?: number;

  constructor(url: string, retryAfterMs?: number) {
    super(429, "Too Many Requests", url);
    this.name = "WPRateLimitError";
    this.retryAfterMs = retryAfterMs;
  }
}

export class WPNetworkError extends WPError {
  constructor(url: string, cause: unknown) {
    super(`WP REST network failure for ${url}`, url, cause);
    this.name = "WPNetworkError";
  }
}

export class WPSchemaError extends WPError {
  readonly zodError: ZodError;

  constructor(url: string, zodError: ZodError) {
    super(
      `WP REST schema validation failed for ${url}: ${zodError.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`,
      url,
      zodError,
    );
    this.name = "WPSchemaError";
    this.zodError = zodError;
  }
}

export class WPReservedSlugError extends WPError {
  readonly collisions: ReadonlyArray<{ id: number; slug: string }>;

  constructor(collisions: ReadonlyArray<{ id: number; slug: string }>) {
    super(
      `Reserved slug collision: ${collisions.map((c) => `${c.slug} (id=${c.id})`).join(", ")}`,
      "",
    );
    this.name = "WPReservedSlugError";
    this.collisions = collisions;
  }
}
