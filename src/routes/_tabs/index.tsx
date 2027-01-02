import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LinkSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { z } from "zod";

import { AllClearIllustration, NoOrdersIllustration } from "@/components/illustrations";
import { useOpenOrders, usePhotoUrls, useProfile, useStatusWithUndo } from "@/hooks";
import { byUrgency, groupForToday, headline, weekBoard } from "@/lib/order-rules";
import OrderCardSkeleton from "@/components/order-card-skeleton";
import AddOrderButton from "@/components/add-order-button";
import { buttonVariants } from "@/components/ui/button";
import EmptyState from "@/components/empty-state";
import ErrorPanel from "@/components/error-panel";
import ChalkLogo from "@/components/chalk-logo";
import ChalkDust from "@/components/chalk-dust";
import { todayIn } from "@/lib/due-dates";
import { longDate } from "@/lib/format";
import { paths } from "@/paths";

import LinkRequests from "./-today/link-requests";
import OrderGroup from "./-today/order-group";
import WeekBoard from "./-today/week-board";

const searchSchema = z.object({
  // A day tapped on the week board, e.g. ?day=2026-12-31
  day: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute("/_tabs/")({
  validateSearch: searchSchema,
  component: TodayPage,
});

function TodayPage() {
  // hooks
  const { data: profile } = useProfile();
  const openOrders = useOpenOrders();
  const changeStatus = useStatusWithUndo();
  const orders = openOrders.data ?? [];
  const photoUrls = usePhotoUrls(orders.map((order) => order.photo_paths[0] ?? null));

  // routes or navigation
  const { day } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });

  if (!profile) return null; // the guard has already loaded it

  // variables
  const today = todayIn(profile.timezone);
  const groups = groupForToday(orders, today);
  const board = weekBoard(orders, today);
  const top = headline({ late: groups.late.length, today: groups.today.length, tomorrow: groups.tomorrow.length });
  const dayOrders = day ? orders.filter((order) => order.status === "to_do" && order.due_on === day).sort(byUrgency) : [];
  const nothingSoon = groups.late.length + groups.today.length + groups.tomorrow.length + groups.ready.length === 0;
  const groupProps = { today, itemWord: profile.item_word, photoUrls: photoUrls.data, onStatus: changeStatus };

  // functions
  const selectDay = (date: string) => void navigate({ search: { day: date === day ? undefined : date }, replace: true });

  return (
    <>
      <header className="relative overflow-hidden bg-brand px-6 pt-[calc(env(safe-area-inset-top)+24px)] pb-8 text-white">
        <ChalkDust />
        <div className="relative mx-auto max-w-md">
          <div className="flex h-11 items-center justify-between">
            <ChalkLogo className="-ml-1 h-10" />
            <div className="flex items-center gap-2.5">
              <Link
                to={paths.links.list}
                aria-label="Order links"
                className="grid size-11 place-items-center rounded-full bg-white/15 text-white transition-transform duration-150 focus-visible:outline-white active:scale-90"
              >
                <LinkSimpleIcon size={22} weight="bold" aria-hidden="true" />
              </Link>
              <AddOrderButton onBrand />
            </div>
          </div>
          {openOrders.isPending ? (
            <div aria-hidden="true" className="mt-6 h-10 w-2/3 animate-pulse rounded-full bg-white/15" />
          ) : (
            <>
              <h1 className="type-headline mt-6">{top.title}</h1>
              <p className="mt-2 text-base text-white/85">{top.line}</p>
            </>
          )}
          <WeekBoard days={board} selectedDate={day} onSelect={selectDay} />
        </div>
      </header>

      <main className="mx-auto max-w-md px-6 pb-8">
        {openOrders.isError && openOrders.data && (
          <p className="mt-6 rounded-input bg-surface px-4 py-3.5 text-sm text-ink-soft">No connection. Showing your saved orders.</p>
        )}

        {!day && <LinkRequests itemWord={profile.item_word} />}

        {openOrders.isPending ? (
          <div className="mt-9">
            <OrderCardSkeleton />
          </div>
        ) : openOrders.isError && !openOrders.data ? (
          <ErrorPanel title="Couldn't load your orders." onRetry={() => void openOrders.refetch()} />
        ) : day ? (
          <>
            <div className="mt-9 mb-4 flex items-center justify-between gap-3">
              <h2 className="type-section">{day === today ? "Due today" : `Due ${longDate(day)}`}</h2>
              <button type="button" onClick={() => selectDay(day)} className="h-11 font-semibold text-brand-text">
                Show all
              </button>
            </div>
            {dayOrders.length === 0 ? (
              <EmptyState illustration={<AllClearIllustration className="w-32" />} title="Nothing due that day" line="A good day to get ahead." />
            ) : (
              <OrderGroup orders={dayOrders} showDue={false} {...groupProps} />
            )}
          </>
        ) : nothingSoon ? (
          orders.length === 0 ? (
            <EmptyState
              illustration={<NoOrdersIllustration />}
              title="Nothing on the board"
              line="Add an order when it comes in. It takes a photo and a name."
              action={
                <Link to={paths.orders.add} className={buttonVariants({ className: "w-full text-[17px]" })}>
                  <PlusIcon size={20} weight="bold" aria-hidden="true" />
                  Add order
                </Link>
              }
            />
          ) : (
            <EmptyState
              illustration={<AllClearIllustration />}
              title="All clear"
              line="Nothing late, due today or tomorrow. Tap a day above to see what's coming."
            />
          )
        ) : (
          <>
            <OrderGroup title="Late" late orders={groups.late} {...groupProps} />
            <OrderGroup title="Today" orders={groups.today} showDue={false} {...groupProps} />
            <OrderGroup title="Tomorrow" orders={groups.tomorrow} showDue={false} {...groupProps} />
            <OrderGroup title="Ready to hand over" orders={groups.ready} {...groupProps} />
          </>
        )}
      </main>
    </>
  );
}
