import { CheckIcon, LinkSimpleIcon, PhoneIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { useAcceptRequest, useDeclineRequest, useOrderRequests } from "@/hooks";
import type { OrderRequestModel } from "@/models/order-request";
import ConfirmSheet from "@/components/confirm-sheet";
import { formatMoney, longDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";

interface LinkRequestsInterface {
  itemWord: string;
}

/** Orders customers sent through the order link, waiting to be accepted. Hidden when there are none. */
export default function LinkRequests({ itemWord }: LinkRequestsInterface) {
  // state
  const [declining, setDeclining] = useState<OrderRequestModel | null>(null);

  // hooks
  const requests = useOrderRequests();
  const accept = useAcceptRequest();
  const decline = useDeclineRequest();

  // functions
  const acceptRequest = (request: OrderRequestModel) => {
    haptic();
    accept.mutate(request.id, {
      onSuccess: (order) => {
        haptic("success");
        toast.success("Added to your orders", { description: `${order.customer_name}, due ${longDate(order.due_on)}` });
      },
      onError: (error) => {
        haptic("warning");
        toast.error("Couldn't add it", { description: error.message });
      },
    });
  };

  const declineRequest = (request: OrderRequestModel) => {
    decline.mutate(request.id, {
      onSuccess: () => toast("Request declined", { description: `Let ${request.customer_name} know if you haven't.` }),
      onError: (error) => {
        haptic("warning");
        toast.error("Couldn't decline it", { description: error.message });
      },
    });
  };

  if (requests.isError && !requests.data) {
    return (
      <p className="mt-6 flex items-center justify-between gap-3 rounded-input bg-surface px-4 py-3 text-sm text-ink-soft">
        Couldn't check for orders from your link.
        <button type="button" onClick={() => void requests.refetch()} className="min-h-11 shrink-0 font-semibold text-brand-text">
          Try again
        </button>
      </p>
    );
  }

  const open = requests.data ?? [];
  if (open.length === 0) return null;

  return (
    <section>
      <h2 className="type-section mt-9 mb-4 flex items-center gap-2.5">
        <LinkSimpleIcon size={22} weight="bold" aria-hidden="true" className="text-brand-text" />
        New from your link
        <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-sans text-sm font-semibold text-brand-text tabular-nums">{open.length}</span>
      </h2>

      {open.map((request) => {
        const busy = (accept.isPending && accept.variables === request.id) || (decline.isPending && decline.variables === request.id);
        return (
          <article key={request.id} className="mb-3 rounded-card bg-surface p-4 inset-ring-2 inset-ring-brand-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="line-clamp-2 font-semibold break-words">{request.item || itemWord}</p>
                <p className="mt-1 text-sm text-ink-soft">{request.customer_name}</p>
              </div>
              {request.speed === "rush" && (
                <span className="shrink-0 rounded-full bg-rush px-[9px] py-0.5 text-xs font-bold text-rush-ink">Rush</span>
              )}
            </div>

            {request.items && request.items.length > 0 && (
              <ul className="mt-3 grid gap-1 text-sm">
                {request.items.map((line, index) => (
                  <li key={index} className="flex justify-between gap-3">
                    <span className="min-w-0 break-words">
                      {line.quantity} × {line.name}
                    </span>
                    <span className="shrink-0 tabular-nums">{formatMoney(line.price_minor * line.quantity)}</span>
                  </li>
                ))}
              </ul>
            )}
            {request.total_minor !== null && (
              <p className="mt-2 flex justify-between gap-3 border-t border-line pt-2 text-sm font-semibold">
                <span>Total{request.rush_fee_minor !== null ? " (with rush fee)" : ""}</span>
                <span className="tabular-nums">{formatMoney(request.total_minor)}</span>
              </p>
            )}

            {request.details && <p className="mt-3 line-clamp-3 text-sm break-words whitespace-pre-line">{request.details}</p>}

            <dl className="mt-3 grid gap-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-ink-soft">Wants it by</dt>
                <dd className="font-semibold">{longDate(request.needed_by)}</dd>
              </div>
              {request.rush_fee_minor !== null && (
                <div className="flex gap-1.5">
                  <dt className="text-ink-soft">Rush fee shown</dt>
                  <dd className="font-semibold">{formatMoney(request.rush_fee_minor)}</dd>
                </div>
              )}
              {request.deposit_minor !== null && (
                <div className="flex gap-1.5">
                  <dt className="text-ink-soft">Ask them to pay</dt>
                  <dd className="font-semibold">{formatMoney(request.deposit_minor)}</dd>
                </div>
              )}
            </dl>

            <a
              href={`tel:${request.phone.replace(/[^\d+]/g, "")}`}
              className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-text"
            >
              <PhoneIcon size={18} aria-hidden="true" />
              {request.phone}
            </a>

            <div className="mt-3 grid grid-cols-[1fr_auto] gap-2.5">
              <Button size="sm" onClick={() => acceptRequest(request)} disabled={busy}>
                <CheckIcon size={18} weight="bold" aria-hidden="true" />
                {accept.isPending && accept.variables === request.id ? "Adding…" : "Accept"}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setDeclining(request)} disabled={busy}>
                Decline
              </Button>
            </div>
          </article>
        );
      })}

      <ConfirmSheet
        open={declining !== null}
        onOpenChange={(isOpen) => !isOpen && setDeclining(null)}
        title="Decline this request?"
        description={declining ? `${declining.customer_name}'s request will be removed. Chalk doesn't tell them, so message them yourself.` : ""}
        confirmLabel="Decline"
        onConfirm={() => {
          if (declining) declineRequest(declining);
          setDeclining(null);
        }}
      />
    </section>
  );
}
