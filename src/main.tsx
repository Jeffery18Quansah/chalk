import { persistQueryClient } from "@tanstack/react-query-persist-client";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/bricolage-grotesque";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/figtree";
import { StrictMode } from "react";

import { persistOptions, queryClient } from "./lib/query-client";
import { relinkPushSubscription } from "./hooks/use-push";
import RouteError from "./components/route-error";
import { routeTree } from "./routeTree.gen";
import "./index.css";

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultErrorComponent: RouteError,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Load the saved copy of the profile and orders before the first screen, so the app opens
// with no signal. It also keeps saving changes from now on.
const [, restored] = persistQueryClient({ queryClient, ...persistOptions });

void restored
  .catch(() => undefined) // a broken saved copy just means starting fresh
  .then(() => {
    // Keep this phone linked for notifications. Quietly does nothing offline or before setup.
    void relinkPushSubscription().catch(() => undefined);

    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </StrictMode>,
    );
  });
