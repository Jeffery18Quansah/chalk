import { createFileRoute, Outlet } from "@tanstack/react-router";

import { requireProfile } from "@/lib/guards";
import BottomBar from "@/components/bottom-bar";

export const Route = createFileRoute("/_tabs")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: TabsLayout,
});

/** Today, Orders and Settings share this layout. The padding keeps the bar from covering an order. */
function TabsLayout() {
  return (
    <div className="min-h-dvh pb-[calc(74px+env(safe-area-inset-bottom))]">
      <Outlet />
      <BottomBar />
    </div>
  );
}
