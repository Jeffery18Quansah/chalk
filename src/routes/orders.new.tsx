import { createFileRoute } from "@tanstack/react-router";

import PlaceholderPage from "@/components/placeholder-page";

export const Route = createFileRoute("/orders/new")({
  component: AddOrderPage,
});

function AddOrderPage() {
  return <PlaceholderPage title="Add order" />;
}
