import { createFileRoute } from "@tanstack/react-router";

import PlaceholderPage from "@/components/placeholder-page";
import { requireProfile } from "@/lib/guards";

export const Route = createFileRoute("/orders/$orderId")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: OrderDetailsPage,
});

function OrderDetailsPage() {
  // routes or navigation
  const { orderId } = Route.useParams();

  return <PlaceholderPage title={`Order ${orderId.slice(0, 8)}`} />;
}
