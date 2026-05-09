import { createFileRoute, notFound } from "@tanstack/react-router";
import { type WPPost, PostSchema, WPNotFoundError } from "@wpcrhub/wpcom-rest";
import { PostView } from "~/components/PostView";
import { wp } from "~/lib/wp";

const POST_FIELDS = "id,slug,title,content,modified,status";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    try {
      const posts = await wp.get(
        `/posts?slug=${encodeURIComponent(params.slug)}&_fields=${POST_FIELDS}`,
        PostSchema.array(),
      );
      const post = posts[0];
      if (!post) throw notFound();
      return { post };
    } catch (err) {
      if (err instanceof WPNotFoundError) throw notFound();
      throw err;
    }
  },
  component: PostPage,
});

function PostPage() {
  const { post } = Route.useLoaderData() as { post: WPPost };
  return <PostView post={post} />;
}
