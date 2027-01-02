import { CaretRightIcon, LinkSimpleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

import { useOrderLinks } from "@/hooks";
import { paths } from "@/paths";

import PayoutAccount from "./payout-account";

/** The way to the links page, and where customers' payments go. Each link sets its own amounts. */
export default function OrderLinkSection() {
  // hooks
  const links = useOrderLinks();

  // variables
  // Until the links load, don't warn that nothing asks for payment.
  const asksForPayment = links.data ? links.data.some((link) => Boolean(link.deposit_minor)) : true;

  return (
    <section>
      <h2 className="type-section mt-10">Order links</h2>

      <Link to={paths.links.list} className="mt-4 flex min-h-[60px] items-center gap-3.5 rounded-input bg-surface px-4 py-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-text">
          <LinkSimpleIcon size={20} weight="bold" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-semibold">Your order links</b>
          <small className="block text-sm text-ink-soft">Make and share links, and set their prices</small>
        </span>
        <CaretRightIcon size={18} className="shrink-0 text-ink-faint" aria-hidden="true" />
      </Link>

      <PayoutAccount hasDeposit={asksForPayment} />
    </section>
  );
}
