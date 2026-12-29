import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";

/** Shown when a screen can't load, usually because there's no connection. */
export default function RouteError({ error }: ErrorComponentProps) {
  // hooks
  const queryClient = useQueryClient();
  const router = useRouter();

  // functions
  const retry = () => {
    void queryClient.resetQueries().then(() => router.invalidate());
  };

  return (
    <main role="alert" className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[calc(env(safe-area-inset-top)+48px)]">
      <h1 className="type-section">Couldn't open Chalk</h1>
      <p className="mt-2 text-ink-soft">Check your connection, then try again.</p>
      <p className="mt-3 text-sm break-words text-ink-faint">{error instanceof Error ? error.message : String(error)}</p>
      <Button className="mt-6 w-full" onClick={retry}>
        Try again
      </Button>
    </main>
  );
}
