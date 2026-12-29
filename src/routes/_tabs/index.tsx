import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PlusIcon } from "@phosphor-icons/react";
import { z } from "zod";

import { byUrgency, groupForToday, headline, weekBoard } from "@/lib/order-rules";
import { useOpenOrders, usePhotoUrls, useProfile, useStatusWithUndo } from "@/hooks";
import logoOnBrand from "@/assets/chalk-horizontal-on-plum.svg";
import OrderCardSkeleton from "@/components/order-card-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { AllClearIllustration, NoOrdersIllustration } from "@/components/illustrations";
import EmptyState from "@/components/empty-state";
import ChalkDust from "@/components/chalk-dust";
import ErrorPanel from "@/components/error-panel";
import { todayIn } from "@/lib/due-dates";
import { longDate } from "@/lib/format";
import { paths } from "@/paths";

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
  const photoUrls = usePhotoUrls(orders.map((order) => order.photo_path));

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
      <header className="relative overflow-hidden bg-brand px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-[22px] text-white">
        <ChalkDust />
        <div className="relative mx-auto max-w-md">
          <div className="flex h-11 items-center">
            <img src={logoOnBrand} alt="Chalk" className="-ml-1 h-10 w-auto" />
          </div>
          {openOrders.isPending ? (
            <div aria-hidden="true" className="mt-[18px] h-10 w-2/3 animate-pulse rounded-full bg-white/15" />
          ) : (
            <>
              <h1 className="type-headline mt-[18px]">{top.title}</h1>
              <p className="mt-1.5 text-base">{top.line}</p>
            </>
          )}
          <WeekBoard days={board} selectedDate={day} onSelect={selectDay} />
        </div>
      </header>

      <main className="mx-auto max-w-md px-5 pb-6">
        {openOrders.isError && openOrders.data && (
          <p className="mt-4 rounded-input bg-surface px-4 py-3 text-sm text-ink-soft">No connection. Showing your saved orders.</p>
        )}

        {openOrders.isPending ? (
          <div className="mt-[22px]">
            <OrderCardSkeleton />
          </div>
        ) : openOrders.isError && !openOrders.data ? (
          <ErrorPanel title="Couldn't load your orders." onRetry={() => void openOrders.refetch()} />
        ) : day ? (
          <>
            <div className="mt-[22px] mb-2.5 flex items-center justify-between gap-3">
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
