import { Link } from "@tanstack/react-router";
import { ImagesIcon } from "@phosphor-icons/react";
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
    <article ref={cardRef} className="mb-3 flex items-center gap-3.5 rounded-card bg-surface p-3.5 transition-transform duration-150 has-[a:active]:scale-[0.985] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-text">
      <Link
        to={paths.orders.detailRoute}
        params={{ orderId: order.id }}
        className="flex min-w-0 flex-1 items-center gap-4 rounded-[13px] focus-visible:outline-none"
      >
        <span className="relative shrink-0">
          <OrderPhoto url={photoUrl} customerName={order.customer_name} className="h-[68px] w-[60px] rounded-[13px] text-base" />
          {order.photo_paths.length > 1 && (
            <span className="absolute right-1 bottom-1 flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-px text-[11px] font-semibold text-white tabular-nums">
              <ImagesIcon size={11} weight="bold" aria-hidden="true" />
              {order.photo_paths.length}
              <span className="sr-only"> photos</span>
            </span>
          )}
        </span>
        <span className="min-w-0">
          <strong className="line-clamp-2 text-base leading-snug font-semibold break-words">{title}</strong>
          <small className="mt-1 block truncate text-sm text-ink-soft">{order.customer_name}</small>
          {note && <small className={cn("mt-1 block text-sm", noteIsLate ? "font-semibold text-late" : "text-ink-soft")}>{note}</small>}
          {order.speed === "rush" && (
            <span className="mt-2 inline-block rounded-full bg-rush px-[9px] py-0.5 text-xs font-bold text-rush-ink">Rush</span>
          )}
        </span>
      </Link>
      {action && (
        <button
          type="button"
          onClick={runAction}
          aria-label={`Mark ${title} for ${order.customer_name} ${action.label.toLowerCase()}`}
          className="h-11 shrink-0 rounded-full border-2 border-line bg-page px-4 text-sm font-semibold transition-[transform,border-color,background-color] duration-150 active:scale-95 active:border-brand-text active:bg-brand-soft"
        >
          {action.label}
        </button>
      )}
    </article>
  );
}
