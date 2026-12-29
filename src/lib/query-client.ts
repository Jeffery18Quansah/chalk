import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      // Keep saved copies for a week so orders can be read with no signal.
      gcTime: 7 * 24 * 60 * 60 * 1000,
      // Show the saved copy first, then refresh when there's a connection.
      networkMode: "offlineFirst",
    },
    mutations: {
      networkMode: "offlineFirst",
    },
  },
});

/** Saves the profile and orders on the phone. Photo links expire in an hour, so they aren't saved. */
export const queryPersister = createSyncStoragePersister({
  storage: typeof window === "undefined" ? undefined : window.localStorage,
  key: "chalk-cache",
});

export const persistOptions = {
  persister: queryPersister,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  // Bump this when a saved copy's shape changes, so an old copy isn't read as the new shape.
  buster: "1",
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
      query.state.status === "success" && query.queryKey[0] !== "photo-urls",
  },
};
