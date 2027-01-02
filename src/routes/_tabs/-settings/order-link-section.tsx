import { CaretRightIcon, LinkSimpleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

import TextField from "@/components/order-form/text-field";
import type { ProfileModel } from "@/models/profile";
import { paths } from "@/paths";

import PayoutAccount from "./payout-account";

interface OrderLinkSectionInterface {
  profile: ProfileModel;
  deposit: string;
  rushFee: string;
  onDepositChange: (value: string) => void;
  onRushFeeChange: (value: string) => void;
  errors: Record<string, string>;
}

/** The way to the links page, and what every link charges: the pay to book amount, rush fee and where payments go. */
export default function OrderLinkSection({ profile, deposit, rushFee, onDepositChange, onRushFeeChange, errors }: OrderLinkSectionInterface) {
  return (
    <section>
      <h2 className="type-section mt-10">Order links</h2>

      <Link to={paths.links.list} className="mt-4 flex min-h-[60px] items-center gap-3.5 rounded-input bg-surface px-4 py-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-text">
          <LinkSimpleIcon size={20} weight="bold" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-semibold">Your order links</b>
          <small className="block text-sm text-ink-soft">Make and share links for customers to order</small>
        </span>
        <CaretRightIcon size={18} className="shrink-0 text-ink-faint" aria-hidden="true" />
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <TextField
          id="deposit"
          label="Pay to book (GH₵)"
          inputMode="decimal"
          placeholder="None"
          value={deposit}
          onChange={onDepositChange}
          error={errors.deposit}
        />
        <TextField
          id="rush-fee"
          label="Rush fee (GH₵)"
          inputMode="decimal"
          placeholder="None"
          value={rushFee}
          onChange={onRushFeeChange}
          error={errors.rushFee}
        />
      </div>
      <p className="mt-2 text-sm text-ink-soft">These apply to all your links. Leave empty if you don't charge them.</p>

      <PayoutAccount hasDeposit={Boolean(profile.deposit_minor)} />
    </section>
  );
}
