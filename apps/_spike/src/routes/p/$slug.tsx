import { createFileRoute, notFound } from "@tanstack/react-router";
import { WPNotFoundError, type WPPost } from "@wpcrhub/wpcom-rest";
import { PostView } from "~/components/PostView";
import { wp } from "~/lib/wp";

const POST_FIELDS = "id,slug,title,content,modified,status";

export const Route = createFileRoute("/p/$slug")({
  loader: async ({ params }) => {
    try {
      const posts = await wp.get<WPPost[]>(
        `/posts?slug=${encodeURIComponent(params.slug)}&_fields=${POST_FIELDS}`,
      );
      const post = posts[0];
      if (!post) throw notFound();
      return { post };
    } catch (err) {
      // WP returns an empty array (not a 404) for unknown slugs, but if a
      // future resource hits a real 404 we treat both the same way.
      if (err instanceof WPNotFoundError) throw notFound();
      throw err;
    }
  },
  component: PostPage,
});

function PostPage() {
  const { post } = Route.useLoaderData();
  return <PostView post={post} />;
}
