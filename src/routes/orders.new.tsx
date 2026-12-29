import { createFileRoute } from "@tanstack/react-router";

import PlaceholderPage from "@/components/placeholder-page";
import { requireProfile } from "@/lib/guards";

export const Route = createFileRoute("/orders/new")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: AddOrderPage,
});

function AddOrderPage() {
  return <PlaceholderPage title="Add order" />;
}
