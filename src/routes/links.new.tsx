import { createFileRoute } from "@tanstack/react-router";

import { requireProfile } from "@/lib/guards";
import { useProfile } from "@/hooks";

import LinkForm from "./-links/link-form";

export const Route = createFileRoute("/links/new")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: AddLinkPage,
});

function AddLinkPage() {
  // hooks
  const { data: profile } = useProfile();

  // The guard has already loaded the profile, so this only waits on the very first frame.
  if (!profile) return null;

  return <LinkForm profile={profile} />;
}
