import { describe, expect, it, mock } from "bun:test";
import {
  buildLedger,
  diffLedgers,
  emitCloudflareRedirects,
  type Ledger,
  PostSchema,
  photon,
  srcset,
  validateReserved,
  WPClient,
  WPNotFoundError,
  WPRateLimitError,
  WPReservedSlugError,
  WPSchemaError,
} from "../src/index.ts";

describe("photon", () => {
  it("rewrites WP CDN URLs to i0.wp.com with the source host preserved", () => {
    expect(photon("https://example.com/wp-content/uploads/2026/01/x.jpg", { w: 800, q: 80 })).toBe(
      "https://i0.wp.com/example.com/wp-content/uploads/2026/01/x.jpg?w=800&quality=80",
    );
  });

  it("is idempotent on URLs already on i0/i1/i2.wp.com (only the query is rebuilt)", () => {
    expect(photon("https://i0.wp.com/example.com/x.jpg?w=400", { w: 800 })).toBe(
      "https://i0.wp.com/example.com/x.jpg?w=800",
    );
  });

  it("omits empty query when no opts are passed", () => {
    expect(photon("https://example.com/wp-content/uploads/x.jpg")).toBe(
      "https://i0.wp.com/example.com/wp-content/uploads/x.jpg",
    );
  });

  it("srcset emits one entry per width", () => {
    const s = srcset("https://example.com/x.jpg", [400, 800, 1200], 70);
    expect(s).toMatch(/ 400w/);
    expect(s).toMatch(/ 800w/);
    expect(s).toMatch(/ 1200w/);
    expect(s.split(",").length).toBe(3);
  });
});

describe("WPClient", () => {
  it("constructs and exposes blogId + url()", () => {
    const c = new WPClient({ blogId: 42 });
    expect(c.blogId).toBe(42);
    expect(c.url("/posts")).toBe("https://public-api.wordpress.com/wp/v2/sites/42/posts");
    expect(c.url("posts")).toBe("https://public-api.wordpress.com/wp/v2/sites/42/posts");
  });

  it("uses the injected fetcher (DIP)", async () => {
    const fetcher = mock(
      async () =>
        new Response(JSON.stringify({ ok: 1 }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const c = new WPClient({ blogId: 1, fetch: fetcher });
    const res = await c.get<{ ok: number }>("/anything");
    expect(res.ok).toBe(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("throws WPNotFoundError on 404 (no retry)", async () => {
    const fetcher = mock(async () => new Response("", { status: 404, statusText: "Not Found" }));
    const c = new WPClient({ blogId: 1, fetch: fetcher, retries: 3 });
    await expect(c.get("/missing")).rejects.toBeInstanceOf(WPNotFoundError);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("throws WPRateLimitError on persistent 429", async () => {
    const fetcher = mock(
      async () => new Response("", { status: 429, statusText: "Too Many Requests" }),
    );
    const c = new WPClient({ blogId: 1, fetch: fetcher, retries: 2, retryDelayMs: 1 });
    await expect(c.get("/limited")).rejects.toBeInstanceOf(WPRateLimitError);
  });

  it("validates with Zod when a schema is supplied", async () => {
    const fetcher = mock(
      async () =>
        new Response(JSON.stringify([{ id: 1, slug: "hi" }]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const c = new WPClient({ blogId: 1, fetch: fetcher });
    const posts = await c.get("/posts", PostSchema.array());
    expect(posts[0]?.id).toBe(1);
    expect(posts[0]?.slug).toBe("hi");
  });

  it("throws WPSchemaError when the response shape mismatches", async () => {
    const fetcher = mock(
      async () =>
        new Response(JSON.stringify([{ id: "not-a-number" }]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const c = new WPClient({ blogId: 1, fetch: fetcher });
    await expect(c.get("/posts", PostSchema.array())).rejects.toBeInstanceOf(WPSchemaError);
  });
});

describe("redirects / ledger", () => {
  it("buildLedger sorts by id", () => {
    const l = buildLedger({
      posts: [
        { id: 5, slug: "b", status: "publish" },
        { id: 1, slug: "a", status: "publish" },
      ],
      pages: [],
      fingerprint: "fp",
    });
    expect(l.posts.map((p) => p.id)).toEqual([1, 5]);
  });

  it("diffLedgers detects added / renamed / removed", () => {
    const prev: Ledger = {
      lastBuiltAt: "",
      fingerprint: "",
      posts: [
        { id: 1, slug: "old-name", status: "publish" },
        { id: 2, slug: "stay", status: "publish" },
      ],
      pages: [],
    };
    const curr: Ledger = {
      lastBuiltAt: "",
      fingerprint: "",
      posts: [
        { id: 1, slug: "new-name", status: "publish" }, // renamed
        // id 2 is removed — used to be publish
        { id: 3, slug: "fresh", status: "publish" }, // added
      ],
      pages: [],
    };
    const diff = diffLedgers(prev, curr);
    expect(diff.renamed.map((r) => r.id)).toEqual([1]);
    expect(diff.removed.map((r) => r.id)).toEqual([2]);
    expect(diff.added.map((r) => r.id)).toEqual([3]);
  });

  it("emitCloudflareRedirects produces 301 lines for renamed and removed", () => {
    const diff = {
      added: [],
      renamed: [{ id: 10, oldSlug: "old", newSlug: "new" }],
      removed: [{ id: 11, oldSlug: "gone" }],
    };
    const prev: Ledger = {
      lastBuiltAt: "",
      fingerprint: "",
      posts: [{ id: 10, slug: "old", status: "publish" }],
      pages: [{ id: 11, slug: "gone", status: "publish" }],
    };
    const body = emitCloudflareRedirects(diff, prev);
    expect(body).toContain("/blog/old /blog/new 301");
    expect(body).toContain("/gone / 301");
  });

  it("emitCloudflareRedirects tolerates an empty previous ledger on first build", () => {
    const diff = {
      added: [],
      renamed: [{ id: 10, oldSlug: "old", newSlug: "new" }],
      removed: [{ id: 11, oldSlug: "gone" }],
    };
    expect(() => emitCloudflareRedirects(diff, {} as Ledger)).not.toThrow();
  });

  it("validateReserved throws WPReservedSlugError listing collisions", () => {
    expect(() =>
      validateReserved(
        [
          { id: 1, slug: "ok" },
          { id: 2, slug: "api" },
          { id: 3, slug: "Sitemap" },
        ],
        ["api", "sitemap"],
      ),
    ).toThrow(WPReservedSlugError);
  });

  it("validateReserved is a no-op when there are no collisions", () => {
    expect(() => validateReserved([{ id: 1, slug: "team" }], ["api", "sitemap"])).not.toThrow();
  });

  it("ledger diff handles empty previous ledger (first build)", () => {
    const curr: Ledger = {
      lastBuiltAt: "",
      fingerprint: "",
      posts: [{ id: 1, slug: "first", status: "publish" }],
      pages: [],
    };
    const diff = diffLedgers(null, curr);
    expect(diff.added.length).toBe(1);
    expect(diff.renamed.length).toBe(0);
    expect(diff.removed.length).toBe(0);
  });
});
