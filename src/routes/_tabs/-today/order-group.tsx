import { CaretDownIcon } from "@phosphor-icons/react";
import { useState } from "react";

import type { OrderModel, OrderStatus } from "@/models/order";
import OrderCard from "@/components/order-card";
import { dueNote, isLate } from "@/lib/order-rules";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

/** How many cards a group shows before "Show all". The most urgent come first, so these are the ones to act on. */
const FIRST_FEW = 5;

interface OrderGroupInterface {
  title?: string;
  orders: OrderModel[];
  today: string;
  itemWord: string;
  photoUrls: Record<string, string> | undefined;
  onStatus: (order: OrderModel, status: OrderStatus) => void;
  late?: boolean;
  /** Hide the due line when the heading already says it (e.g. "Today"). */
  showDue?: boolean;
}

/** A heading with its count and order cards. To-do orders get one-tap Ready; ready ones get Delivered. */
export default function OrderGroup({ title, orders, today, itemWord, photoUrls, onStatus, late, showDue = true }: OrderGroupInterface) {
  // state
  const [showAll, setShowAll] = useState(false);

  if (orders.length === 0) return null;

  // variables
  const visible = showAll ? orders : orders.slice(0, FIRST_FEW);
  const hidden = orders.length - visible.length;

  return (
    <section>
      {title && (
        <h2 className={cn("type-section mt-9 mb-4 flex items-center gap-2.5", late && "text-late")}>
          {title}
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 font-sans text-sm font-semibold tabular-nums",
              late ? "bg-late-soft text-late" : "bg-surface text-ink-soft",
            )}
          >
            {orders.length}
          </span>
        </h2>
      )}
      {visible.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          itemWord={itemWord}
          photoUrl={order.photo_paths[0] ? photoUrls?.[order.photo_paths[0]] : undefined}
          note={showDue || isLate(order, today) ? dueNote(order, today) : undefined}
          noteIsLate={isLate(order, today)}
          action={
            order.status === "to_do"
              ? { label: "Ready", onClick: () => onStatus(order, "ready") }
              : { label: "Delivered", onClick: () => onStatus(order, "delivered") }
          }
        />
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => {
            haptic();
            setShowAll(true);
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-line font-semibold text-brand-text active:scale-[0.98] active:bg-brand-soft"
        >
          Show {hidden} more
          <CaretDownIcon size={18} weight="bold" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
