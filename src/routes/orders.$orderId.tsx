import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { CaretLeftIcon, PhoneIcon, WhatsappLogoIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { useOrder, usePhotoUrls, useProfile, useStatusWithUndo } from "@/hooks";
import { longDate, longDateOf, paidText, whatsappNumber } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { LostIllustration } from "@/components/illustrations";
import ConfirmSheet from "@/components/confirm-sheet";
import ErrorPanel from "@/components/error-panel";
import OrderPhoto from "@/components/order-photo";
import type { OrderModel } from "@/models/order";
import { requireProfile } from "@/lib/guards";
import { sourceLabel } from "@/lib/sources";
import { todayIn } from "@/lib/due-dates";
import { cn } from "@/lib/utils";
import { paths } from "@/paths";

import PhotoGallery from "./-order-details/photo-gallery";
import DaysStrip from "./-order-details/days-strip";

export const Route = createFileRoute("/orders/$orderId")({
  beforeLoad: ({ context }) => requireProfile(context.queryClient),
  component: OrderDetailsPage,
});

/** What happened with the "your order is ready" text, by its status on the order. */
const readyTextNote: Record<NonNullable<OrderModel["ready_text_status"]>, (name: string) => string> = {
  sent: (name) => `${name} got a text that it's ready.`,
  failed: (name) => `Couldn't text ${name}. Check the phone number, or call them.`,
  no_phone: (name) => `${name} wasn't texted: there's no phone number on this order.`,
};

function OrderDetailsPage() {
  // state
  const [confirmCancel, setConfirmCancel] = useState(false);

  // hooks
  const { data: profile } = useProfile();
  const { orderId } = Route.useParams();
  const orderQuery = useOrder(orderId);
  const order = orderQuery.data;
  const photoUrls = usePhotoUrls(order?.photo_paths ?? []);
  const changeStatus = useStatusWithUndo();

  // routes or navigation
  const router = useRouter();
  const navigate = useNavigate();

  // functions
  const goBack = () => {
    if (router.history.canGoBack()) router.history.back();
    else void navigate({ to: paths.today });
  };

  const header = (
    <header className="flex items-center justify-between px-3.5 pt-[calc(env(safe-area-inset-top)+20px)] pb-4">
      <button type="button" onClick={goBack} aria-label="Back" className="grid size-11 place-items-center rounded-full">
        <CaretLeftIcon size={24} aria-hidden="true" />
      </button>
      {order && order.status !== "cancelled" && (
        <Link to={paths.orders.editRoute} params={{ orderId }} className="grid h-11 place-items-center px-3 font-semibold text-brand-text">
          Edit
        </Link>
      )}
    </header>
  );

  if (!profile) return null;

  if (orderQuery.isPending) {
    return (
      <div className="mx-auto max-w-md">
        {header}
        <main aria-hidden="true" className="px-6">
          <div className="h-[230px] animate-pulse rounded-sheet bg-surface" />
          <div className="mt-6 h-7 w-2/3 animate-pulse rounded-full bg-surface" />
          <div className="mt-3 h-4 w-1/2 animate-pulse rounded-full bg-surface" />
        </main>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md">
        {header}
        <main className="px-6">
          {orderQuery.isError ? (
            <ErrorPanel title="Couldn't load this order." onRetry={() => void orderQuery.refetch()} />
          ) : (
            <>
              <div className="mt-12 text-center">
                <LostIllustration />
                <h1 className="type-section mt-6">Order not found</h1>
                <p className="mt-2 text-ink-soft">It may have been removed, or the link is wrong.</p>
              </div>
              <Link to={paths.today} className={buttonVariants({ variant: "secondary", className: "mt-8 w-full" })}>
                Go to Today
              </Link>
            </>
          )}
        </main>
      </div>
    );
  }

  // variables
  const today = todayIn(profile.timezone);
  const title = order.item || profile.item_word;
  const firstName = order.customer_name.trim().split(/\s+/)[0];
  const whatsapp = order.phone ? whatsappNumber(order.phone) : null;
  const money = paidText(order.paid_minor, order.price_minor);
  const from = order.source === "other" ? "" : `, from ${sourceLabel(order.source)}`;
  const facts = [
    { label: profile.details_label, value: order.details },
    { label: "Paid", value: money },
    { label: "Phone", value: order.phone },
    { label: "Notes", value: order.notes },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value));

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      {header}

      <main className="flex-1 px-6 pb-10">
        {order.photo_paths.length > 1 ? (
          <PhotoGallery paths={order.photo_paths} urls={photoUrls.data} title={title} />
        ) : (
          <OrderPhoto
            url={order.photo_paths[0] ? photoUrls.data?.[order.photo_paths[0]] : undefined}
            customerName={order.customer_name}
            alt={`Photo of ${title}`}
            className="h-[230px] w-full rounded-sheet text-[48px]"
          />
        )}

        <h1 className="type-order-name mt-7 mb-1.5">{title}</h1>
        <p className="text-ink-soft">
          {order.customer_name}
          {from}
        </p>
        {order.speed === "rush" && (
          <span className="mt-3 inline-block rounded-full bg-rush px-[9px] py-0.5 text-xs font-bold text-rush-ink">Rush</span>
        )}

        {order.status === "to_do" && <DaysStrip orderedOn={order.ordered_on} dueOn={order.due_on} today={today} />}
        {order.status === "ready" && (
          <p className="mt-8 font-display text-[20px] font-bold">
            Ready to hand over{order.ready_at ? ` since ${longDateOf(order.ready_at, profile.timezone)}` : ""}
          </p>
        )}
        {order.status === "delivered" && (
          <p className="mt-8 font-display text-[20px] font-bold">
            Delivered{order.delivered_at ? ` ${longDateOf(order.delivered_at, profile.timezone)}` : ""}
          </p>
        )}
        {order.status === "cancelled" && <p className="mt-8 font-display text-[20px] font-bold text-late">Cancelled</p>}
        {order.status !== "to_do" && <p className="mt-1.5 text-sm text-ink-soft">Was due {longDate(order.due_on)}</p>}
        {(order.status === "ready" || order.status === "delivered") && order.ready_text_status && (
          <p className={cn("mt-1.5 text-sm", order.ready_text_status === "sent" ? "text-ink-soft" : "font-semibold text-late")}>
            {readyTextNote[order.ready_text_status](firstName)}
          </p>
        )}

        {facts.length > 0 && (
          <dl className="mt-8">
            {facts.map((fact) => (
              <div key={fact.label} className="flex justify-between gap-4 border-t border-line py-4">
                <dt className="text-ink-soft">{fact.label}</dt>
                <dd className="text-right font-semibold break-words whitespace-pre-line">{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {order.status === "to_do" || order.status === "ready" ? (
          <button type="button" onClick={() => setConfirmCancel(true)} className="mt-6 h-11 font-semibold text-late">
            Cancel order
          </button>
        ) : (
          <button type="button" onClick={() => changeStatus(order, "to_do")} className="mt-6 h-11 font-semibold text-brand-text">
            Move back to To do
          </button>
        )}
      </main>

      <div className="sticky bottom-0 grid gap-3 border-t border-line bg-page px-6 pt-4 pb-[calc(env(safe-area-inset-bottom)+28px)]">
        {order.status === "to_do" && (
          <Button className="w-full text-[17px]" onClick={() => changeStatus(order, "ready")}>
            Mark ready
          </Button>
        )}
        {order.status === "ready" && (
          <Button className="w-full text-[17px]" onClick={() => changeStatus(order, "delivered")}>
            Mark delivered
          </Button>
        )}
        {order.phone && (
          <div className="flex gap-3">
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "secondary", className: "flex-1" })}
              >
                <WhatsappLogoIcon size={20} aria-hidden="true" />
                Message {firstName}
              </a>
            )}
            <a
              href={`tel:${order.phone.replace(/[^\d+]/g, "")}`}
              aria-label={`Call ${order.customer_name}`}
              className={buttonVariants({ variant: "secondary", className: whatsapp ? "w-[54px] px-0" : "flex-1" })}
            >
              <PhoneIcon size={20} aria-hidden="true" />
              {!whatsapp && `Call ${firstName}`}
            </a>
          </div>
        )}
      </div>

      <ConfirmSheet
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel this order?"
        description={`${title} for ${order.customer_name} will leave Today and the reminders. You can undo straight after.`}
        confirmLabel="Cancel order"
        onConfirm={() => changeStatus(order, "cancelled")}
      />
    </div>
  );
}
