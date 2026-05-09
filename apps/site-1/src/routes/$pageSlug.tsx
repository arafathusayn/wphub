import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageSchema, WPNotFoundError, type WPPage } from "@wpcrhub/wpcom-rest";
import { PostView } from "~/components/PostView";
import { wp } from "~/lib/wp";

const PAGE_FIELDS = "id,slug,title,content,modified,status";

/**
 * Content-driven catch-all for top-level WP pages. Slug list enumerated at
 * build via vite.config's pages[] array. Reserved slugs are filtered out
 * (and the build fails earlier if a reserved slug ever reaches here).
 */
export const Route = createFileRoute("/$pageSlug")({
  loader: async ({ params }) => {
    try {
      const pages = await wp.get(
        `/pages?slug=${encodeURIComponent(params.pageSlug)}&_fields=${PAGE_FIELDS}`,
        PageSchema.array(),
      );
      const page = pages[0];
      if (!page) throw notFound();
      return { page };
    } catch (err) {
      if (err instanceof WPNotFoundError) throw notFound();
      throw err;
    }
  },
  component: PageRoute,
});

function PageRoute() {
  const { page } = Route.useLoaderData() as { page: WPPage };
  // PostView accepts WPPost-shaped objects; WPPage is structurally compatible
  // for the fields PostView reads (id, slug, title, content, modified).
  return <PostView post={page} />;
}
