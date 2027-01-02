import { createFileRoute, Link } from "@tanstack/react-router";

import { LostIllustration } from "@/components/illustrations";
import { buttonVariants } from "@/components/ui/button";
import { useOrderLinks, useProfile } from "@/hooks";
import ErrorPanel from "@/components/error-panel";
import { requireProfile } from "@/lib/guards";
import { paths } from "@/paths";

import LinkForm from "./-links/link-form";

export const Route = createFileRoute("/links/$linkId")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: EditLinkPage,
});

function EditLinkPage() {
  // hooks
  const { data: profile } = useProfile();
  const { linkId } = Route.useParams();
  const links = useOrderLinks();

  // variables
  const link = links.data?.find((item) => item.id === linkId);

  if (!profile || links.isPending) {
    return <div aria-hidden="true" className="mx-auto mt-24 h-40 max-w-md animate-pulse rounded-card bg-surface" />;
  }

  if (links.isError) {
    return (
      <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+24px)]">
        <ErrorPanel title="Couldn't load this link." onRetry={() => void links.refetch()} />
      </main>
    );
  }

  if (!link) {
    return (
      <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+64px)] text-center">
        <LostIllustration />
        <h1 className="type-section mt-6">This link was deleted</h1>
        <Link to={paths.links.list} replace className={buttonVariants({ variant: "secondary", className: "mt-8 w-full" })}>
          Back to your links
        </Link>
      </main>
    );
  }

  // Keyed by id so the form starts fresh if another link opens in its place.
  return <LinkForm key={link.id} profile={profile} link={link} />;
}
