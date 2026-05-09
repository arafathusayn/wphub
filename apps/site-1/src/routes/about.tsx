import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageSchema, WPNotFoundError, type WPPage } from "@wpcrhub/wpcom-rest";
import { HtmlText } from "~/components/HtmlText";
import { wp } from "~/lib/wp";

export const Route = createFileRoute("/about")({
  loader: async () => {
    try {
      const pages = await wp.get(
        "/pages?slug=about&_fields=id,slug,title,content,modified,status",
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
  component: AboutPage,
});

function AboutPage() {
  const { page } = Route.useLoaderData() as { page: WPPage };
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui", maxWidth: 720 }}>
      <HtmlText as="h1" html={page.title?.rendered} />
      <HtmlText as="article" html={page.content?.rendered} />
    </main>
  );
}
