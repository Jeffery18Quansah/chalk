import { createFileRoute } from "@tanstack/react-router";

import PlaceholderPage from "@/components/placeholder-page";

export const Route = createFileRoute("/_tabs/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  return <PlaceholderPage title="Settings" />;
}
