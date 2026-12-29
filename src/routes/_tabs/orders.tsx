import { createFileRoute } from "@tanstack/react-router";

import PlaceholderPage from "@/components/placeholder-page";

export const Route = createFileRoute("/_tabs/orders")({
  component: OrdersPage,
});

function OrdersPage() {
  return <PlaceholderPage title="Orders" />;
}
