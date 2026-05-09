import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>__SITE_NAME__</h1>
      <p>Replace this with the real homepage.</p>
    </main>
  );
}
