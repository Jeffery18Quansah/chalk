import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CaretLeftIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import { toast } from "sonner";
import gsap from "gsap";

import { useCreateOrder, useDueCounts, usePhotoUrls, useUpdateOrder } from "@/hooks";
import type { OrderModel, OrderSource, OrderSpeed } from "@/models/order";
import { readyByChoices, todayIn } from "@/lib/due-dates";
import ChoiceButton from "@/components/choice-button";
import { addOrderFormSchema } from "@/schemas/order";
import type { ProfileModel } from "@/models/profile";
import { Button } from "@/components/ui/button";
import { shrinkPhoto } from "@/lib/photo";
import { haptic } from "@/lib/haptics";
import { paths } from "@/paths";

import ReadyByPicker from "./ready-by-picker";
import SourceChips from "./source-chips";
import PhotoPicker from "./photo-picker";
import TextField from "./text-field";

gsap.registerPlugin(useGSAP);

interface OrderFormInterface {
  profile: ProfileModel;
  /** The order being edited. Leave out to add a new one. */
  order?: OrderModel;
}

interface Draft {
  customerName: string;
  speed: OrderSpeed;
  dueOn: string | null;
  source: OrderSource | null;
  item: string;
  details: string;
  phone: string;
  notes: string;
  price: string;
  paid: string;
}

interface Photo {
  blob: Blob;
  url: string;
}

const moreFields = ["item", "details", "phone", "notes", "price", "paid"];

/** After a failed save, bring the first problem into view (after React has shown the messages). */
function focusFirstError(root: HTMLElement | null) {
  window.requestAnimationFrame(() => {
    const field = root?.querySelector<HTMLElement>("[aria-invalid=true], [data-error]");
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.focus({ preventScroll: true });
  });
}

function moneyText(minor: number | null): string {
  return minor === null ? "" : String(minor / 100);
}

/** Add order and Edit order. Everything typed stays on screen if saving fails. */
export default function OrderForm({ profile, order }: OrderFormInterface) {
  // variables
  const isEdit = Boolean(order);
  const today = todayIn(profile.timezone);
  // A standard order's date counts from the day it was ordered.
  const standardFrom = order?.ordered_on ?? today;
  const choicesFor = (speed: OrderSpeed) =>
    readyByChoices({ speed, today: speed === "standard" ? standardFrom : today, usualDays: profile.usual_days, workingDays: profile.working_days });

  // state
  const [draft, setDraft] = useState<Draft>(() =>
    order
      ? {
          customerName: order.customer_name,
          speed: order.speed,
          dueOn: order.due_on,
          source: order.source === "other" || order.source === "link" ? null : order.source,
          item: order.item ?? "",
          details: order.details ?? "",
          phone: order.phone ?? "",
          notes: order.notes ?? "",
          price: moneyText(order.price_minor),
          paid: moneyText(order.paid_minor),
        }
      : {
          customerName: "",
          speed: "standard",
          dueOn: choicesFor("standard")[0],
          source: null,
          item: "",
          details: "",
          phone: "",
          notes: "",
          price: "",
          paid: "",
        },
  );
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(() => Boolean(order && (order.item || order.details || order.phone || order.notes || order.price_minor !== null)));
  const [showErrors, setShowErrors] = useState(false);

  // hooks
  const scope = useRef<HTMLDivElement>(null);
  const savedPhoto = usePhotoUrls([order?.photo_path ?? null]);
  const dueCounts = useDueCounts(today);
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder();

  // routes or navigation
  const navigate = useNavigate();

  // variables
  const save = isEdit ? updateOrder : createOrder;
  const choices = choicesFor(draft.speed);
  const parsed = addOrderFormSchema.safeParse({ ...draft, source: draft.source ?? (order?.source === "link" ? "link" : "other") });
  const errors: Record<string, string> = {};
  if (showErrors && !parsed.success) {
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  }
  // When editing, don't count this order in its own date.
  const counts =
    dueCounts.data && order?.status === "to_do"
      ? { ...dueCounts.data, [order.due_on]: Math.max(0, (dueCounts.data[order.due_on] ?? 0) - 1) }
      : dueCounts.data;
  const photoUrl = photo?.url ?? (order?.photo_path ? savedPhoto.data?.[order.photo_path] : undefined) ?? null;

  // effect
  useEffect(() => {
    // Free the photo preview's memory when it changes or the screen closes.
    return () => {
      if (photo) URL.revokeObjectURL(photo.url);
    };
  }, [photo]);

  useGSAP(
    () => {
      if (!showMore) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-more]", { height: 0, opacity: 0, duration: 0.25, ease: "power2.out", clearProps: "height" });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.from("[data-more]", { opacity: 0, duration: 0.2 });
      });
    },
    { scope, dependencies: [showMore] },
  );

  // functions
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const changeSpeed = (speed: OrderSpeed) => {
    // Standard fills in its own date; rush waits for him to pick one.
    setDraft((current) => ({ ...current, speed, dueOn: speed === "standard" ? choicesFor("standard")[0] : null }));
  };

  const pickPhoto = (file: File) => {
    setPhotoBusy(true);
    setPhotoError(null);
    shrinkPhoto(file)
      .then((blob) => {
        haptic();
        setPhoto({ blob, url: URL.createObjectURL(blob) });
      })
      .catch((error: Error) => setPhotoError(error.message))
      .finally(() => setPhotoBusy(false));
  };

  const submit = () => {
    if (!parsed.success) {
      haptic("warning");
      setShowErrors(true);
      if (parsed.error.issues.some((issue) => moreFields.includes(String(issue.path[0])))) setShowMore(true);
      focusFirstError(scope.current);
      return;
    }

    const form = parsed.data;
    const fields = {
      customer_name: form.customerName,
      item: form.item,
      speed: form.speed,
      source: form.source,
      due_on: form.dueOn,
      phone: form.phone,
      details: form.details,
      notes: form.notes,
      price_minor: form.price,
      paid_minor: form.paid,
    };

    if (order) {
      updateOrder.mutate(
        { order, changes: fields, photo: photo?.blob ?? null },
        {
          onError: () => haptic("warning"),
          onSuccess: () => {
            haptic("success");
            toast.success("Changes saved");
            void navigate({ to: paths.orders.detailRoute, params: { orderId: order.id }, replace: true });
          },
        },
      );
      return;
    }

    createOrder.mutate(
      { photo: photo?.blob ?? null, order: { ...fields, ordered_on: today } },
      {
        onError: () => haptic("warning"),
        onSuccess: () => {
          haptic("success");
          toast.success("Order saved");
          void navigate({ to: paths.today, replace: true });
        },
      },
    );
  };

  return (
    <div ref={scope} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center gap-1.5 px-3.5 pt-[calc(env(safe-area-inset-top)+20px)] pb-4">
        {order ? (
          <Link to={paths.orders.detailRoute} params={{ orderId: order.id }} aria-label="Back" className="grid size-11 place-items-center rounded-full">
            <CaretLeftIcon size={24} aria-hidden="true" />
          </Link>
        ) : (
          <Link to={paths.today} aria-label="Back" className="grid size-11 place-items-center rounded-full">
            <CaretLeftIcon size={24} aria-hidden="true" />
          </Link>
        )}
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">{isEdit ? "Edit order" : "Add order"}</h1>
      </header>

      <main className="flex-1 px-6 pb-10">
        <PhotoPicker photoUrl={photoUrl} busy={photoBusy} error={photoError} onPick={pickPhoto} />

        <TextField
          id="customer"
          label="Customer"
          value={draft.customerName}
          onChange={(value) => update("customerName", value)}
          error={errors.customerName}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
        />

        <fieldset className="mt-6">
          <legend className="mb-2.5 block text-[15px] font-semibold">How fast?</legend>
          <div className="grid grid-cols-2 gap-2.5">
            <ChoiceButton
              selected={draft.speed === "standard"}
              onClick={() => changeSpeed("standard")}
              className="h-[52px] rounded-input text-base"
            >
              Standard
            </ChoiceButton>
            <ChoiceButton
              selected={draft.speed === "rush"}
              selectedClassName="bg-rush text-rush-ink"
              onClick={() => changeSpeed("rush")}
              className="h-[52px] rounded-input text-base"
            >
              Rush
            </ChoiceButton>
          </div>
        </fieldset>

        <ReadyByPicker
          key={draft.speed}
          choices={choices}
          today={today}
          value={draft.dueOn}
          onChange={(date) => update("dueOn", date)}
          counts={counts}
          countsFailed={dueCounts.isError}
          onRetryCounts={() => void dueCounts.refetch()}
          error={errors.dueOn}
        />

        <SourceChips value={draft.source} onChange={(source) => update("source", source)} />

        {showMore ? (
          <div data-more className="overflow-hidden">
            <TextField
              id="item"
              label="What is it?"
              placeholder={profile.item_word}
              value={draft.item}
              onChange={(value) => update("item", value)}
              autoCapitalize="sentences"
            />
            <TextField
              id="details"
              label={profile.details_label}
              value={draft.details}
              onChange={(value) => update("details", value)}
              multiline
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                id="price"
                label="Price (GH₵)"
                inputMode="decimal"
                placeholder="0.00"
                value={draft.price}
                onChange={(value) => update("price", value)}
                error={errors.price}
              />
              <TextField
                id="paid"
                label="Paid (GH₵)"
                inputMode="decimal"
                placeholder="0.00"
                value={draft.paid}
                onChange={(value) => update("paid", value)}
                error={errors.paid}
              />
            </div>
            <TextField
              id="phone"
              label="Phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={draft.phone}
              onChange={(value) => update("phone", value)}
            />
            <TextField id="notes" label="Notes" value={draft.notes} onChange={(value) => update("notes", value)} multiline />
          </div>
        ) : (
          <button type="button" onClick={() => setShowMore(true)} className="mt-5 h-11 font-semibold text-brand-text">
            Add details, price or phone
          </button>
        )}
      </main>

      <div className="sticky bottom-0 grid gap-3 border-t border-line bg-page px-6 pt-4 pb-[calc(env(safe-area-inset-bottom)+28px)]">
        {save.isError && (
          <div role="alert" className="rounded-card bg-late-soft p-4 text-late">
            <p className="font-semibold">Couldn't save. Everything you typed is still here.</p>
            <p className="mt-1 text-sm break-words">{save.error.message}</p>
          </div>
        )}
        <Button className="w-full text-[17px]" onClick={submit} disabled={save.isPending || photoBusy}>
          {save.isPending ? "Saving…" : save.isError ? "Try again" : isEdit ? "Save changes" : "Save order"}
        </Button>
      </div>
    </div>
  );
}
