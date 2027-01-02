import { useEffect, useRef, useState } from "react";

import { checkPaymentService, getOrderLinkService, LinkOffError, sendOrderRequestService } from "@/services/order-link";
import { DeliveredIllustration, LostIllustration, OfflineIllustration } from "@/components/illustrations";
import { checkOrderRequest, addDays, itemsSummary, orderAmounts, priceOrder } from "../../supabase/functions/_shared/order-link-rules";
import type { FieldErrors, OrderLinkInfoModel } from "@/models/order-link";
import TextField from "@/components/order-form/text-field";
import ChoiceButton from "@/components/choice-button";
import { formatMoney, longDate } from "@/lib/format";
import ErrorPanel from "@/components/error-panel";

import ItemPicker from "./item-picker";
import { Button } from "@/components/ui/button";
import { applyTheme } from "@/lib/theme";
import { haptic } from "@/lib/haptics";

type Page =
  | { state: "loading" }
  | { state: "link_off" }
  | { state: "load_failed" }
  | { state: "form"; info: OrderLinkInfoModel }
  | { state: "checking_payment" }
  | { state: "payment"; info: OrderLinkInfoModel; outcome: "pending" | "failed"; reference: string }
  | { state: "sent"; info: OrderLinkInfoModel; neededBy: string; paid: boolean };

interface Draft {
  customerName: string;
  phone: string;
  item: string;
  details: string;
  speed: "standard" | "rush";
  neededBy: string;
  website: string;
  /** How many of each of the link's items, by item id. */
  quantities: Record<string, number>;
}

const emptyDraft: Draft = { customerName: "", phone: "", item: "", details: "", speed: "standard", neededBy: "", website: "", quantities: {} };

/** The token in /o/<token>. */
function tokenFromAddress(): string {
  return window.location.pathname.split("/")[2] ?? "";
}

/** What was typed, kept in this tab while the customer is on Paystack's page, to restore when they come back. */
interface Saved {
  requestId: string;
  draft: Draft;
}

const savedKey = (token: string) => `chalk-order-${token}`;

function readSaved(token: string): Saved | null {
  try {
    return JSON.parse(sessionStorage.getItem(savedKey(token)) ?? "null");
  } catch {
    return null;
  }
}

/** The public page a customer opens from the business's order link. */
export default function OrderLinkPage() {
  // state
  const [page, setPage] = useState<Page>({ state: "loading" });
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  // hooks
  // One id per order: a double tap or a retry sends the same id, so the business gets it once.
  const requestId = useRef<string>(crypto.randomUUID());
  const formRef = useRef<HTMLFormElement>(null);

  // variables
  const token = tokenFromAddress();

  // effect
  useEffect(() => {
    load();
    // Loads once when the page opens: the token never changes on this page.
  }, []);

  // functions
  function load() {
    setPage({ state: "loading" });
    getOrderLinkService(token)
      .then((info) => {
        applyTheme(info.theme, { remember: false });
        // Paystack sends the customer back with ?reference=… after paying (or giving up).
        const reference = new URLSearchParams(window.location.search).get("reference");
        if (reference) checkPayment(info, reference);
        else {
          // A named link says what it is for, so start "What would you like?" with that.
          setDraft({ ...emptyDraft, item: info.link.title ?? "" });
          setPage({ state: "form", info });
        }
      })
      .catch((error: unknown) => setPage({ state: error instanceof LinkOffError ? "link_off" : "load_failed" }));
  }

  function checkPayment(info: OrderLinkInfoModel, reference: string) {
    setPage({ state: "checking_payment" });
    const saved = readSaved(token);
    if (saved) {
      requestId.current = saved.requestId;
      setDraft(saved.draft);
    }

    checkPaymentService(token, reference)
      .then((check) => {
        if (check.result === "paid") {
          haptic("success");
          sessionStorage.removeItem(savedKey(token));
          window.history.replaceState(null, "", window.location.pathname);
          setPage({ state: "sent", info, neededBy: check.neededBy, paid: true });
        } else if (check.result === "unknown") {
          window.history.replaceState(null, "", window.location.pathname);
          setPage({ state: "form", info });
        } else {
          if (check.result === "failed") haptic("warning");
          setPage({ state: "payment", info, outcome: check.result, reference });
        }
      })
      .catch(() => setPage({ state: "payment", info, outcome: "pending", reference }));
  }

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    // Picking items answers the item list's message.
    setErrors((current) => ({ ...current, [key === "quantities" ? "items" : key]: undefined }));
  };

  const showFirstError = () => {
    window.requestAnimationFrame(() => {
      const field = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-error]");
      field?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.focus({ preventScroll: true });
    });
  };

  const send = (info: OrderLinkInfoModel) => {
    if (sending || redirecting) return;
    setProblem(null);

    // On a link with items, the picks name the order. The server prices them again from the link itself.
    const picks = Object.entries(draft.quantities).map(([id, quantity]) => ({ id, quantity }));
    const priced = info.link.items.length > 0 ? priceOrder(info.link.items, picks) : null;
    const input = {
      token,
      requestId: requestId.current,
      customerName: draft.customerName,
      phone: draft.phone,
      item: priced?.ok ? itemsSummary(priced.lines) : draft.item,
      details: draft.details,
      speed: draft.speed,
      neededBy: draft.speed === "rush" ? draft.neededBy : null,
      website: draft.website,
      items: priced ? picks : undefined,
    };

    const checked = checkOrderRequest(input, { today: info.today, standardDate: info.standardDate });
    const found: FieldErrors = checked.ok ? {} : { ...checked.errors };
    if (priced) delete found.item; // the item list replaces "What would you like?"
    if (priced && !priced.ok) found.items = priced.error;
    if (Object.keys(found).length > 0) {
      haptic("warning");
      setErrors(found);
      showFirstError();
      return;
    }

    setSending(true);
    sendOrderRequestService(input)
      .then((result) => {
        if (result.result === "pay") {
          // Off to Paystack. Keep what was typed in this tab, for when they come back.
          sessionStorage.setItem(savedKey(token), JSON.stringify({ requestId: requestId.current, draft } satisfies Saved));
          setRedirecting(true);
          window.location.assign(result.url);
          return;
        }
        if (result.result === "sent") {
          haptic("success");
          setPage({ state: "sent", info, neededBy: result.neededBy, paid: false });
          window.scrollTo({ top: 0 });
          return;
        }
        haptic("warning");
        if (result.result === "invalid") {
          setErrors(result.fields);
          showFirstError();
        } else if (result.result === "link_off") setPage({ state: "link_off" });
        else if (result.result === "too_many") setProblem("Too many orders were sent from here in the last hour. Please try again later.");
        else setProblem("Something went wrong on our side. Your order wasn't sent. Please tap Send order again.");
      })
      .catch(() => {
        haptic("warning");
        setProblem("No connection. Your order hasn't been sent yet. Check your signal, then tap Send order again.");
      })
      .finally(() => setSending(false));
  };

  const sendAnother = () => {
    requestId.current = crypto.randomUUID();
    setErrors({});
    if (page.state === "sent") {
      setDraft({ ...emptyDraft, item: page.info.link.title ?? "" });
      setPage({ state: "form", info: page.info });
    }
  };

  const backToForm = (info: OrderLinkInfoModel) => {
    window.history.replaceState(null, "", window.location.pathname);
    setPage({ state: "form", info });
  };

  if (page.state === "loading") {
    return (
      <div aria-hidden="true" className="mx-auto max-w-md">
        <div className="h-[170px] animate-pulse bg-brand" />
        <div className="space-y-6 px-6 pt-8">
          {[0, 1, 2].map((index) => (
            <div key={index}>
              <div className="h-4 w-28 animate-pulse rounded-full bg-surface" />
              <div className="mt-2.5 h-[52px] animate-pulse rounded-input bg-surface" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page.state === "link_off") {
    return (
      <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+64px)] text-center">
        <LostIllustration />
        <h1 className="type-section mt-6">This order link is switched off</h1>
        <p className="mt-2 text-ink-soft">Ask the business for their new link, or message them directly.</p>
      </main>
    );
  }

  if (page.state === "load_failed") {
    return (
      <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+24px)]">
        <ErrorPanel title="Couldn't open this order page." onRetry={load} />
      </main>
    );
  }

  if (page.state === "checking_payment") {
    return (
      <main role="status" className="mx-auto grid min-h-dvh max-w-md place-content-center justify-items-center gap-4 px-6 text-center">
        <span aria-hidden="true" className="size-10 animate-spin rounded-full border-4 border-line border-t-brand-text" />
        <p className="font-semibold">Checking your payment…</p>
      </main>
    );
  }

  const { info } = page;
  const business = info.businessName ?? "The business";
  const rushFee = info.rushFeeMinor ? formatMoney(info.rushFeeMinor) : null;
  const hasItems = info.link.items.length > 0;
  const priced = hasItems ? priceOrder(info.link.items, Object.entries(draft.quantities).map(([id, quantity]) => ({ id, quantity }))) : null;
  const amounts = orderAmounts({
    itemsMinor: priced?.ok ? priced.itemsMinor : null,
    speed: draft.speed,
    rushFeeMinor: info.rushFeeMinor,
    depositMinor: info.depositMinor,
  });
  const deposit = amounts.payNowMinor ? formatMoney(amounts.payNowMinor) : null;
  const priceNote = amounts.totalMinor !== null && amounts.payNowMinor === amounts.totalMinor ? "That's the full price." : "It counts towards the full price.";

  if (page.state === "payment") {
    const pending = page.outcome === "pending";
    return (
      <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+56px)] pb-10 text-center">
        <OfflineIllustration />
        <h1 className="type-section mt-6">{pending ? "Waiting for your payment" : "Payment didn't go through"}</h1>
        <p className="mx-auto mt-2 max-w-72 leading-relaxed text-ink-soft">
          {pending
            ? "If you approved it on your phone, it can take a minute. Your order goes through as soon as it arrives."
            : "Your order isn't booked yet, and no money was taken."}
        </p>
        {problem && (
          <p role="alert" className="mt-5 rounded-card bg-late-soft p-4 text-sm font-semibold text-late">
            {problem}
          </p>
        )}
        <div className="mt-8 grid gap-3">
          {pending ? (
            <Button className="w-full" onClick={() => checkPayment(info, page.reference)}>
              Check again
            </Button>
          ) : (
            <Button className="w-full" onClick={() => send(info)} disabled={sending || redirecting}>
              {sending || redirecting ? "Taking you to payment…" : `Try paying again`}
            </Button>
          )}
          <Button variant="secondary" className="w-full" onClick={() => backToForm(info)}>
            Change my order
          </Button>
        </div>
      </main>
    );
  }

  if (page.state === "sent") {
    return (
      <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+56px)] pb-10 text-center">
        <DeliveredIllustration />
        <h1 className="type-section mt-6">{page.paid ? "Order confirmed" : "Order sent"}</h1>
        <p className="mx-auto mt-2 max-w-72 leading-relaxed text-ink-soft">
          {page.paid
            ? `Your payment went through. ${business} has your order for ${longDate(page.neededBy)}.`
            : `${business} will confirm it soon. You asked for it by ${longDate(page.neededBy)}.`}
        </p>
        {deposit && !page.paid && <p className="mx-auto mt-3 max-w-72 text-sm text-ink-soft">They'll tell you how to pay the {deposit} that books it.</p>}
        <Button variant="secondary" className="mt-8 w-full" onClick={sendAnother}>
          Send another order
        </Button>
      </main>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="bg-brand px-6 pt-[calc(env(safe-area-inset-top)+32px)] pb-8 text-white">
        {info.link.title ? (
          <>
            {info.businessName && <p className="text-sm font-semibold text-white/80">{info.businessName}</p>}
            <h1 className="type-headline mt-1 break-words">{info.link.title}</h1>
          </>
        ) : (
          <h1 className="type-headline">{info.businessName ? `Order from ${info.businessName}` : "Send your order"}</h1>
        )}
        {info.link.description && <p className="mt-3 leading-relaxed break-words whitespace-pre-line">{info.link.description}</p>}
        <p className="mt-2 text-white/85">{info.paysOnline && deposit ? `Send your details and pay ${deposit} to book your order.` : `Send your details. ${business} will confirm.`}</p>
      </header>

      {info.link.photoUrls.length > 0 && <LinkPhotos urls={info.link.photoUrls} title={info.link.title ?? business} />}

      <form
        ref={formRef}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          send(info);
        }}
        className="flex flex-1 flex-col"
      >
        <main className="flex-1 px-6 pb-10">
          <TextField
            id="customer-name"
            label="Your name"
            autoComplete="name"
            autoCapitalize="words"
            value={draft.customerName}
            onChange={(value) => update("customerName", value)}
            error={errors.customerName}
          />
          <TextField
            id="phone"
            label="Phone number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={draft.phone}
            onChange={(value) => update("phone", value)}
            error={errors.phone}
          />
          {hasItems ? (
            <ItemPicker
              items={info.link.items}
              quantities={draft.quantities}
              onChange={(quantities) => update("quantities", quantities)}
              error={errors.items}
            />
          ) : (
            <TextField
              id="item"
              label="What would you like?"
              autoCapitalize="sentences"
              value={draft.item}
              onChange={(value) => update("item", value)}
              error={errors.item}
            />
          )}
          <TextField
            id="details"
            label={info.detailsLabel}
            multiline
            value={draft.details}
            onChange={(value) => update("details", value)}
            error={errors.details}
          />

          <fieldset className="mt-6">
            <legend className="mb-2.5 block text-[15px] font-semibold">When do you need it?</legend>
            <div className="grid grid-cols-2 gap-2.5">
              <ChoiceButton selected={draft.speed === "standard"} onClick={() => update("speed", "standard")} className="min-h-16 rounded-input py-2.5">
                About {info.usualDays} {info.usualDays === 1 ? "day" : "days"}
                <small className="block text-[13px] font-medium text-ink-soft [[aria-pressed=true]_&]:text-inherit">
                  Ready {longDate(info.standardDate)}
                </small>
              </ChoiceButton>
              <ChoiceButton
                selected={draft.speed === "rush"}
                selectedClassName="bg-rush text-rush-ink"
                onClick={() => update("speed", "rush")}
                className="min-h-16 rounded-input py-2.5"
              >
                Sooner
                <small className="block text-[13px] font-medium text-ink-soft [[aria-pressed=true]_&]:text-inherit">
                  {rushFee ? `+${rushFee} rush fee` : "Pick a date"}
                </small>
              </ChoiceButton>
            </div>

            {draft.speed === "rush" && (
              <div className="mt-5">
                <label htmlFor="needed-by" className="mb-2.5 block text-[15px] font-semibold">
                  Date you need it
                </label>
                <input
                  id="needed-by"
                  type="date"
                  min={info.today}
                  max={addDays(info.standardDate, -1)}
                  value={draft.neededBy}
                  onChange={(event) => update("neededBy", event.target.value)}
                  aria-invalid={Boolean(errors.neededBy)}
                  aria-describedby={errors.neededBy ? "needed-by-error" : undefined}
                  className="h-[52px] w-full rounded-input bg-surface px-4 text-[17px] aria-[invalid=true]:inset-ring-2 aria-[invalid=true]:inset-ring-late"
                />
                {errors.neededBy && (
                  <p id="needed-by-error" className="mt-2.5 text-sm font-semibold text-late">
                    {errors.neededBy}
                  </p>
                )}
                {rushFee && <p className="mt-2.5 text-sm text-ink-soft">Rush adds {rushFee} to the price.</p>}
              </div>
            )}
          </fieldset>

          {amounts.totalMinor !== null && (
            <div className="mt-8 flex items-baseline justify-between gap-4 rounded-card bg-brand-soft px-4 py-3.5">
              <span className="font-semibold">
                Total
                {draft.speed === "rush" && rushFee && <small className="block text-sm font-medium text-ink-soft">Includes {rushFee} rush fee</small>}
              </span>
              <b className="font-display text-2xl tabular-nums">{formatMoney(amounts.totalMinor)}</b>
            </div>
          )}

          {deposit && (
            <p className={`${amounts.totalMinor !== null ? "mt-3" : "mt-8"} rounded-card bg-surface p-4 text-sm leading-relaxed text-ink-soft`}>
              {info.paysOnline ? (
                <>
                  You'll pay <b className="text-ink">{deposit}</b> now by mobile money or card to book your order. {priceNote}
                </>
              ) : (
                <>
                  Pay <b className="text-ink">{deposit}</b> to book your order. {priceNote} {business} will tell you how to pay.
                </>
              )}
            </p>
          )}

          {/* A trap for bots: hidden from people and screen readers. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website">Website</label>
            <input id="website" tabIndex={-1} autoComplete="off" value={draft.website} onChange={(event) => update("website", event.target.value)} />
          </div>
        </main>

        <div className="sticky bottom-0 grid gap-3 border-t border-line bg-page px-6 pt-4 pb-[calc(env(safe-area-inset-bottom)+28px)]">
          {problem && (
            <p role="alert" className="rounded-card bg-late-soft p-4 text-sm font-semibold text-late">
              {problem}
            </p>
          )}
          <Button type="submit" className="w-full text-[17px]" disabled={sending || redirecting}>
            {redirecting ? "Taking you to payment…" : sending ? "Sending…" : info.paysOnline && deposit ? `Pay ${deposit} and send` : "Send order"}
          </Button>
          <p className="text-center text-xs text-ink-faint">Orders are kept with Chalk</p>
        </div>
      </form>
    </div>
  );
}

interface LinkPhotosInterface {
  urls: string[];
  title: string;
}

/** The link's photos under the header: one fills the width, more scroll sideways. */
function LinkPhotos({ urls, title }: LinkPhotosInterface) {
  if (urls.length === 1) {
    return <img src={urls[0]} alt={title} className="mx-6 mt-6 aspect-[4/3] w-[calc(100%-48px)] rounded-card bg-surface object-cover" />;
  }

  return (
    <ul className="flex snap-x snap-mandatory scroll-px-6 gap-2.5 overflow-x-auto px-6 pt-6 [scrollbar-width:none]" aria-label="Photos">
      {urls.map((url, index) => (
        <li key={url} className="w-[70%] shrink-0 snap-start">
          <img src={url} alt={`${title}, photo ${index + 1}`} className="aspect-[4/5] w-full rounded-card bg-surface object-cover" />
        </li>
      ))}
    </ul>
  );
}
