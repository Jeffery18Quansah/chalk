import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import gsap from "gsap";

import type { OrderModel } from "@/models/order";
import { cn } from "@/lib/utils";
import { paths } from "@/paths";

import OrderPhoto from "./order-photo";

interface OrderCardInterface {
  order: OrderModel;
  photoUrl: string | undefined;
  itemWord: string;
  /** The small line under the customer, e.g. "1 day late" or "Delivered Tue 29 Dec". */
  note?: string;
  noteIsLate?: boolean;
  action?: { label: string; onClick: () => void };
}

/** One order in a list. Tapping it opens the order; the button on the right is one-tap Ready or Delivered. */
export default function OrderCard({ order, photoUrl, itemWord, note, noteIsLate, action }: OrderCardInterface) {
  // hooks
  const cardRef = useRef<HTMLElement>(null);

  // variables
  const title = order.item || itemWord;

  // functions
  const runAction = () => {
    if (!action) return;
    const card = cardRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!card) return action.onClick();

    // The finished card slides away, then the change is made.
    gsap.to(card, {
      x: reduced ? 0 : 28,
      opacity: 0,
      duration: reduced ? 0.15 : 0.22,
      ease: "power2.in",
      onComplete: () => {
        gsap.set(card, { clearProps: "transform,opacity" });
        action.onClick();
      },
    });
  };

  return (
    <article ref={cardRef} className="mb-2.5 flex items-center gap-3 rounded-card bg-surface py-2.5 pr-3 pl-2.5 transition-transform duration-150 has-[a:active]:scale-[0.985]">
      <Link
        to={paths.orders.detailRoute}
        params={{ orderId: order.id }}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-[13px]"
      >
        <OrderPhoto url={photoUrl} customerName={order.customer_name} className="h-[68px] w-[60px] rounded-[13px] text-base" />
        <span className="min-w-0">
          <strong className="block truncate text-base leading-tight font-semibold">{title}</strong>
          <small className="mt-[3px] block truncate text-sm text-ink-soft">{order.customer_name}</small>
          {note && <small className={cn("mt-[3px] block text-sm", noteIsLate ? "font-semibold text-late" : "text-ink-soft")}>{note}</small>}
          {order.speed === "rush" && (
            <span className="mt-[5px] inline-block rounded-full bg-rush px-[9px] py-0.5 text-xs font-bold text-rush-ink">Rush</span>
          )}
        </span>
      </Link>
      {action && (
        <button
          type="button"
          onClick={runAction}
          aria-label={`Mark ${title} for ${order.customer_name} ${action.label.toLowerCase()}`}
          className="h-11 shrink-0 rounded-full border-2 border-line bg-page px-3.5 text-sm font-semibold transition-[transform,border-color,background-color] duration-150 active:scale-95 active:border-brand-text active:bg-brand-soft"
        >
          {action.label}
        </button>
      )}
    </article>
  );
}
