import { createFileRoute } from "@tanstack/react-router";

import { requireProfile } from "@/lib/guards";
import { useOrderLinks, useProfile } from "@/hooks";

import LinkForm from "./-links/link-form";

export const Route = createFileRoute("/links/new")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: AddLinkPage,
});

function AddLinkPage() {
  // hooks
  const { data: profile } = useProfile();
  const links = useOrderLinks();

  // The guard has already loaded the profile. Wait for the links too, for the main link's amounts.
  if (!profile || links.isPending) return null;

  // If the links couldn't load, the new link simply starts with no amounts.
  const main = links.data?.find((link) => link.is_main);
  return <LinkForm profile={profile} startingAmounts={main} />;
}
