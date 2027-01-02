import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { CaretLeftIcon, PlusIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { useOrderLinks, usePhotoUrls, useProfile, useTurnOrderLink } from "@/hooks";
import { NoOrdersIllustration } from "@/components/illustrations";
import { buttonVariants } from "@/components/ui/button";
import type { OrderLinkModel } from "@/models/order-link";
import EmptyState from "@/components/empty-state";
import ErrorPanel from "@/components/error-panel";
import { requireProfile } from "@/lib/guards";
import { todayIn } from "@/lib/due-dates";
import { haptic } from "@/lib/haptics";
import { paths } from "@/paths";

import LinkCard from "./-links/link-card";

export const Route = createFileRoute("/links/")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: LinksPage,
});

/** Every order link: the main one and any others the business makes. Opened from the Today header. */
function LinksPage() {
  // hooks
  const { data: profile } = useProfile();
  const links = useOrderLinks();
  const covers = usePhotoUrls((links.data ?? []).map((link) => link.photo_paths[0] ?? null));
  const turnLink = useTurnOrderLink();

  // routes or navigation
  const router = useRouter();
  const navigate = useNavigate();

  if (!profile) return null; // the guard has already loaded it

  // variables
  const today = todayIn(profile.timezone);

  // functions
  const goBack = () => {
    if (router.history.canGoBack()) router.history.back();
    else void navigate({ to: paths.today });
  };

  const turn = (link: OrderLinkModel, on: boolean) => {
    turnLink.mutate(
      { link, on },
      {
        onSuccess: () => {
          if (on) haptic("success");
          toast(on ? "Link is on" : "Link is off", { description: on ? "Customers can order with it." : "Customers can't use it until you switch it back on." });
        },
        onError: (error) => {
          haptic("warning");
          toast.error(on ? "Couldn't turn it on" : "Couldn't turn it off", { description: error.message });
        },
      },
    );
  };

  const addButton = (
    <Link to={paths.links.add} onClick={() => haptic()} className={buttonVariants({ className: "w-full" })}>
      <PlusIcon size={20} weight="bold" aria-hidden="true" />
      Add a link
    </Link>
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center justify-between px-3.5 pt-[calc(env(safe-area-inset-top)+20px)] pb-2">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={goBack} aria-label="Back" className="grid size-11 place-items-center rounded-full">
            <CaretLeftIcon size={24} aria-hidden="true" />
          </button>
          <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">Order links</h1>
        </div>
        <Link
          to={paths.links.add}
          aria-label="Add link"
          onClick={() => haptic()}
          className="mr-2 grid size-11 place-items-center rounded-full bg-action text-action-ink transition-transform duration-150 active:scale-90"
        >
          <PlusIcon size={22} weight="bold" aria-hidden="true" />
        </Link>
      </header>

      <main className="flex-1 px-6 pb-10">
        <p className="leading-relaxed text-ink-soft">
          Put a link in your status. Customers tap it to send you an order, and you accept it. You can make separate links for different things, like a new style or this week's menu.
        </p>

        {links.isPending ? (
          <ul aria-hidden="true" className="mt-6 grid gap-3">
            {[0, 1].map((index) => (
              <li key={index} className="h-[150px] animate-pulse rounded-card bg-surface" />
            ))}
          </ul>
        ) : links.isError ? (
          <ErrorPanel title="Couldn't load your links." onRetry={() => void links.refetch()} />
        ) : links.data.length === 0 ? (
          <EmptyState illustration={<NoOrdersIllustration />} title="No links yet" line="Add a link to share with customers." action={addButton} />
        ) : (
          <>
            <ul className="mt-6 grid gap-3">
              {links.data.map((link) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  today={today}
                  coverUrl={link.photo_paths[0] ? covers.data?.[link.photo_paths[0]] : undefined}
                  businessName={profile.business_name}
                  turning={turnLink.isPending && turnLink.variables?.link.id === link.id}
                  onTurn={(on) => turn(link, on)}
                />
              ))}
            </ul>
            {links.data.length === 1 && <div className="mt-6">{addButton}</div>}
          </>
        )}

        <p className="mt-8 text-sm leading-relaxed text-ink-soft">
          Customers who pay in the app pay into the account in Settings.{" "}
          <Link to={paths.settings} className="font-semibold text-brand-text underline underline-offset-2">
            Open Settings
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
