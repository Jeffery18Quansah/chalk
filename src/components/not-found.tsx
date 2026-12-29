import { Link } from "@tanstack/react-router";

import { LostIllustration } from "@/components/illustrations";
import { buttonVariants } from "@/components/ui/button";
import { paths } from "@/paths";

/** Shown for an address Chalk doesn't have, e.g. an old or mistyped link. */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+64px)] text-center">
      <LostIllustration />
      <h1 className="type-section mt-6">Page not found</h1>
      <p className="mt-2 text-ink-soft">This link may be old or mistyped.</p>
      <Link to={paths.today} className={buttonVariants({ variant: "secondary", className: "mt-8 w-full" })}>
        Go to Today
      </Link>
    </main>
  );
}
