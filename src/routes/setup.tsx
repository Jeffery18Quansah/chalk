import { createFileRoute } from "@tanstack/react-router";

import PlaceholderPage from "@/components/placeholder-page";

export const Route = createFileRoute("/setup")({
  component: SetupPage,
});

function SetupPage() {
  return <PlaceholderPage title="What do you make?" />;
}
