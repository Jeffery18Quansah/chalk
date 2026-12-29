import { createFileRoute, Link } from "@tanstack/react-router";

import { buttonVariants } from "@/components/ui/button";
import OrderForm from "@/components/order-form/order-form";
import ErrorPanel from "@/components/error-panel";
import { useOrder, useProfile } from "@/hooks";
import { requireProfile } from "@/lib/guards";
import { paths } from "@/paths";

export const Route = createFileRoute("/orders/$orderId_/edit")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: EditOrderPage,
});

function EditOrderPage() {
  // hooks
  const { data: profile } = useProfile();
  const { orderId } = Route.useParams();
  const orderQuery = useOrder(orderId);

  if (!profile || orderQuery.isPending) return null;

  if (!orderQuery.data) {
    return (
      <main className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+48px)]">
        {orderQuery.isError ? (
          <ErrorPanel title="Couldn't load this order." onRetry={() => void orderQuery.refetch()} />
        ) : (
          <>
            <h1 className="type-section">Order not found</h1>
            <Link to={paths.today} className={buttonVariants({ variant: "secondary", className: "mt-6 w-full" })}>
              Go to Today
            </Link>
          </>
        )}
      </main>
    );
  }

  return <OrderForm profile={profile} order={orderQuery.data} />;
}
