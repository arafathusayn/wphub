import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageSchema, WPNotFoundError, type WPPage } from "@wpcrhub/wpcom-rest";
import { HtmlText } from "~/components/HtmlText";
import { wp } from "~/lib/wp";

const PAGE_FIELDS = "id,slug,title,content,modified,status";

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
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <HtmlText as="h1" html={page.title?.rendered} />
      <HtmlText as="article" html={page.content?.rendered} />
    </main>
  );
}
