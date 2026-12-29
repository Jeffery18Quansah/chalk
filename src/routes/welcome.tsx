import { createFileRoute } from "@tanstack/react-router";

import PlaceholderPage from "@/components/placeholder-page";

export const Route = createFileRoute("/welcome")({
  component: WelcomePage,
});

function WelcomePage() {
  return <PlaceholderPage title="Never miss a delivery date" />;
}
