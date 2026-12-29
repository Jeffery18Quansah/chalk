import { createFileRoute } from "@tanstack/react-router";

import OrderForm from "@/components/order-form/order-form";
import { requireProfile } from "@/lib/guards";
import { useProfile } from "@/hooks";

export const Route = createFileRoute("/orders/new")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: AddOrderPage,
});

function AddOrderPage() {
  // hooks
  const { data: profile } = useProfile();

  // The guard has already loaded the profile, so this only waits on the very first frame.
  if (!profile) return null;

  return <OrderForm profile={profile} />;
}
