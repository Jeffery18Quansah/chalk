import { CaretDownIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { DeliveredIllustration, HandOverIllustration, NoMatchIllustration, NoOrdersIllustration } from "@/components/illustrations";
import { useOrders, usePhotoUrls, useProfile, useStatusWithUndo } from "@/hooks";
import OrderCardSkeleton from "@/components/order-card-skeleton";
import AddOrderButton from "@/components/add-order-button";
import { buttonVariants } from "@/components/ui/button";
import ChoiceButton from "@/components/choice-button";
import { dueNote, isLate } from "@/lib/order-rules";
import EmptyState from "@/components/empty-state";
import ErrorPanel from "@/components/error-panel";
import type { OrderModel } from "@/models/order";
import OrderCard from "@/components/order-card";
import { longDateOf } from "@/lib/format";
import { todayIn } from "@/lib/due-dates";
import { haptic } from "@/lib/haptics";
import { paths } from "@/paths";

const filters = [
  { value: "to_do", label: "To do" },
  { value: "ready", label: "Ready" },
  { value: "delivered", label: "Delivered" },
] as const;

/** Cards shown at once. More load with "Show more", so a long list stays quick and photos aren't all fetched up front. */
const PAGE_SIZE = 30;

const searchSchema = z.object({
  show: z.enum(["to_do", "ready", "delivered"]).catch("to_do"),
  q: z.string().catch(""),
});

export const Route = createFileRoute("/_tabs/orders")({
  validateSearch: searchSchema,
  component: OrdersPage,
});

const empty = {
  to_do: { title: "Nothing to do", line: "New orders show up here until they're ready.", Illustration: NoOrdersIllustration },
  ready: { title: "Nothing to hand over", line: "Orders you mark ready wait here for the customer.", Illustration: HandOverIllustration },
  delivered: { title: "Nothing delivered yet", line: "Handed-over orders are kept here.", Illustration: DeliveredIllustration },
};

function OrdersPage() {
  // routes or navigation
  const { show, q } = Route.useSearch();
  const navigate = useNavigate({ from: "/orders" });

  // state
  const [searchText, setSearchText] = useState(q);
  // How many cards to show, remembered per filter and search so changing either starts again from the top.
  const [page, setPage] = useState({ list: "", size: PAGE_SIZE });

  // hooks
  const { data: profile } = useProfile();
  const ordersQuery = useOrders(show, q);
  const changeStatus = useStatusWithUndo();
  // Marking an order ready changes it in place at once, so keep only the ones that still match.
  const orders = (ordersQuery.data ?? []).filter((order) => order.status === show);
  const list = `${show}|${q}`;
  const pageSize = page.list === list ? page.size : PAGE_SIZE;
  const visible = orders.slice(0, pageSize);
  const photoUrls = usePhotoUrls(visible.map((order) => order.photo_paths[0] ?? null));

  // effect
  useEffect(() => {
    // Search a moment after typing stops, not on every key.
    const timer = window.setTimeout(() => {
      if (searchText.trim() !== q) void navigate({ search: (prev) => ({ ...prev, q: searchText.trim() }), replace: true });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchText, q, navigate]);

  if (!profile) return null;

  // variables
  const today = todayIn(profile.timezone);
  const EmptyIllustration = empty[show].Illustration;

  // functions
  const noteFor = (order: OrderModel) => {
    if (order.status === "delivered") return order.delivered_at ? `Delivered ${longDateOf(order.delivered_at, profile.timezone)}` : "Delivered";
    return dueNote(order, today);
  };

  const actionFor = (order: OrderModel) => {
    if (order.status === "to_do") return { label: "Ready", onClick: () => changeStatus(order, "ready") };
    if (order.status === "ready") return { label: "Delivered", onClick: () => changeStatus(order, "delivered") };
    return undefined;
  };

  return (
    <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+32px)] pb-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="type-headline">Orders</h1>
        <AddOrderButton />
      </div>

      <div className="relative mt-6">
        <MagnifyingGlassIcon size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-faint" />
        <input
          type="search"
          aria-label="Search orders"
          placeholder="Search name, phone or details"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          enterKeyHint="search"
          className="h-[52px] w-full rounded-input bg-surface pr-4 pl-11 text-[17px] placeholder:text-ink-faint"
        />
      </div>

      <div role="group" aria-label="Show" className="mt-4 grid grid-cols-3 gap-2.5">
        {filters.map((filter) => (
          <ChoiceButton
            key={filter.value}
            selected={show === filter.value}
            onClick={() => void navigate({ search: (prev) => ({ ...prev, show: filter.value }), replace: true })}
            className="h-11 rounded-full text-[15px]"
          >
            {filter.label}
          </ChoiceButton>
        ))}
      </div>

      <div className="mt-7">
        {ordersQuery.isPending ? (
          <OrderCardSkeleton />
        ) : ordersQuery.isError && !ordersQuery.data ? (
          <ErrorPanel title="Couldn't load your orders." onRetry={() => void ordersQuery.refetch()} />
        ) : orders.length === 0 ? (
          q ? (
            <EmptyState
              illustration={<NoMatchIllustration />}
              title={`No match for “${q}”`}
              line="Try part of a name, a phone number or a word from the details."
            />
          ) : (
            <EmptyState
              illustration={<EmptyIllustration />}
              title={empty[show].title}
              line={empty[show].line}
              action={
                show === "to_do" && (
                  <Link to={paths.orders.add} className={buttonVariants({ className: "w-full text-[17px]" })}>
                    <PlusIcon size={20} weight="bold" aria-hidden="true" />
                    Add order
                  </Link>
                )
              }
            />
          )
        ) : (
          <>
            {ordersQuery.isError && <p className="mb-4 text-sm text-ink-soft">No connection. Showing your saved orders.</p>}
            <p className="mb-4 text-sm text-ink-soft tabular-nums">
              {orders.length === 1 ? "1 order" : `${orders.length} orders`}
            </p>
            {visible.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                itemWord={profile.item_word}
                photoUrl={order.photo_paths[0] ? photoUrls.data?.[order.photo_paths[0]] : undefined}
                note={noteFor(order)}
                noteIsLate={isLate(order, today)}
                action={actionFor(order)}
              />
            ))}
            {visible.length < orders.length && (
              <button
                type="button"
                onClick={() => {
                  haptic();
                  setPage({ list, size: pageSize + PAGE_SIZE });
                }}
                className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-line font-semibold text-brand-text active:scale-[0.98] active:bg-brand-soft"
              >
                Show more ({orders.length - visible.length} left)
                <CaretDownIcon size={18} weight="bold" aria-hidden="true" />
              </button>
            )}
            {show === "delivered" && orders.length === 200 && (
              <p className="mt-4 text-center text-sm text-ink-soft">Showing the latest 200. Search to find older ones.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
