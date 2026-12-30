import { useNavigate, useRouter } from "@tanstack/react-router";
import { CaretLeftIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import { toast } from "sonner";
import gsap from "gsap";

import { useCreateOrder, useDueCounts, usePhotoUrls, useUpdateOrder } from "@/hooks";
import type { OrderModel, OrderSource, OrderSpeed } from "@/models/order";
import { readyByChoices, todayIn, type DueCounts } from "@/lib/due-dates";
import ChoiceButton from "@/components/choice-button";
import { MAX_PHOTOS, shrinkPhoto } from "@/lib/photo";
import { addOrderFormSchema } from "@/schemas/order";
import type { ProfileModel } from "@/models/profile";
import { Button } from "@/components/ui/button";
import { minorToInputText } from "@/lib/money";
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
  /** False until a date is tapped: a standard order then follows the first free day as the day counts load. */
  datePicked: boolean;
  source: OrderSource | null;
  item: string;
  details: string;
  phone: string;
  notes: string;
  price: string;
  paid: string;
}

/** A photo on the form: one already saved (its storage path), or a new one waiting to upload. */
type FormPhoto = { key: string; path: string } | { key: string; blob: Blob; url: string };

const moreFields = ["item", "details", "phone", "notes", "price", "paid"];

/** After a failed save, bring the first problem into view (after React has shown the messages). */
function focusFirstError(root: HTMLElement | null) {
  window.requestAnimationFrame(() => {
    const field = root?.querySelector<HTMLElement>("[aria-invalid=true], [data-error]");
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.focus({ preventScroll: true });
  });
}

/** Add order and Edit order. Everything typed stays on screen if saving fails. */
export default function OrderForm({ profile, order }: OrderFormInterface) {
  // variables
  const isEdit = Boolean(order);
  const today = todayIn(profile.timezone);
  // A standard order's date counts from the day it was ordered.
  const standardFrom = order?.ordered_on ?? today;
  const choicesFor = (speed: OrderSpeed, counts?: DueCounts) =>
    readyByChoices({
      speed,
      today: speed === "standard" ? standardFrom : today,
      usualDays: profile.usual_days,
      workingDays: profile.working_days,
      counts,
      maxPerDay: profile.max_per_day,
    });

  // state
  const [draft, setDraft] = useState<Draft>(() =>
    order
      ? {
          customerName: order.customer_name,
          speed: order.speed,
          dueOn: order.due_on,
          datePicked: true,
          source: order.source === "other" || order.source === "link" ? null : order.source,
          item: order.item ?? "",
          details: order.details ?? "",
          phone: order.phone ?? "",
          notes: order.notes ?? "",
          price: minorToInputText(order.price_minor),
          paid: minorToInputText(order.paid_minor),
        }
      : {
          customerName: "",
          speed: "standard",
          dueOn: null,
          datePicked: false,
          source: null,
          item: "",
          details: "",
          phone: "",
          notes: "",
          price: "",
          paid: "",
        },
  );
  const [photos, setPhotos] = useState<FormPhoto[]>(() => (order?.photo_paths ?? []).map((path) => ({ key: path, path })));
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(() => Boolean(order && (order.item || order.details || order.phone || order.notes || order.price_minor !== null)));
  const [showErrors, setShowErrors] = useState(false);

  // hooks
  const scope = useRef<HTMLDivElement>(null);
  const savedPhotoUrls = usePhotoUrls(order?.photo_paths ?? []);
  const latestPhotos = useRef(photos);
  const dueCounts = useDueCounts(today);
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder();

  // routes or navigation
  const navigate = useNavigate();
  const router = useRouter();

  // variables
  const save = isEdit ? updateOrder : createOrder;
  // When editing, don't count this order in its own date.
  const counts =
    dueCounts.data && order?.status === "to_do"
      ? { ...dueCounts.data, [order.due_on]: Math.max(0, (dueCounts.data[order.due_on] ?? 0) - 1) }
      : dueCounts.data;
  const choices = choicesFor(draft.speed, counts);
  const dueOn = draft.speed === "standard" && !draft.datePicked ? choices[0] : draft.dueOn;
  const parsed = addOrderFormSchema.safeParse({ ...draft, dueOn, source: draft.source ?? (order?.source === "link" ? "link" : "other") });
  const errors: Record<string, string> = {};
  if (showErrors && !parsed.success) {
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  }
  const pickerPhotos = photos.map((photo) => ({ key: photo.key, url: "url" in photo ? photo.url : savedPhotoUrls.data?.[photo.path] }));

  // effect
  useEffect(() => {
    latestPhotos.current = photos;
  }, [photos]);

  useEffect(() => {
    // Free the new photos' previews when the screen closes.
    return () => {
      for (const photo of latestPhotos.current) if ("url" in photo) URL.revokeObjectURL(photo.url);
    };
  }, []);

  useGSAP(
    () => {
      if (!showMore) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set("[data-more]", { overflow: "hidden" });
        gsap.from("[data-more]", { height: 0, opacity: 0, duration: 0.25, ease: "power2.out", clearProps: "height,overflow" });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.from("[data-more]", { opacity: 0, duration: 0.2 });
      });
    },
    { scope, dependencies: [showMore] },
  );

  // functions
  // Go back to the screen this form was opened from. Opening the previous screen again instead would add it to the
  // history a second time, and its own Back button would then return here, round and round.
  const leave = () => {
    if (router.history.canGoBack()) return router.history.back();
    if (order) void navigate({ to: paths.orders.detailRoute, params: { orderId: order.id }, replace: true });
    else void navigate({ to: paths.today, replace: true });
  };

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const changeSpeed = (speed: OrderSpeed) => {
    // Standard fills in its own date; rush waits for him to pick one.
    setDraft((current) => ({ ...current, speed, dueOn: null, datePicked: false }));
  };

  const pickPhotos = (files: File[]) => {
    const room = MAX_PHOTOS - photos.length;
    const chosen = files.slice(0, room);
    setPhotoBusy(true);
    setPhotoError(null);
    setPhotoNote(files.length > room ? `Only ${MAX_PHOTOS} photos fit on an order, so the first ${room} were added.` : null);

    Promise.all(chosen.map((file) => shrinkPhoto(file)))
      .then((blobs) => {
        haptic();
        const added = blobs.map((blob) => ({ key: crypto.randomUUID(), blob, url: URL.createObjectURL(blob) }));
        setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));
      })
      .catch((error: Error) => setPhotoError(error.message))
      .finally(() => setPhotoBusy(false));
  };

  const removePhoto = (key: string) => {
    haptic();
    setPhotoNote(null);
    setPhotos((current) => {
      const removed = current.find((photo) => photo.key === key);
      if (removed && "url" in removed) URL.revokeObjectURL(removed.url);
      return current.filter((photo) => photo.key !== key);
    });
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
        { order, changes: fields, photos: photos.map((photo) => ("path" in photo ? photo.path : photo.blob)) },
        {
          onError: () => haptic("warning"),
          onSuccess: () => {
            haptic("success");
            toast.success("Changes saved");
            leave();
          },
        },
      );
      return;
    }

    createOrder.mutate(
      { photos: photos.flatMap((photo) => ("blob" in photo ? [photo.blob] : [])), order: { ...fields, ordered_on: today } },
      {
        onError: () => haptic("warning"),
        onSuccess: () => {
          haptic("success");
          toast.success("Order saved");
          leave();
        },
      },
    );
  };

  return (
    <div ref={scope} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center gap-1.5 px-3.5 pt-[calc(env(safe-area-inset-top)+20px)] pb-4">
        <button type="button" onClick={leave} aria-label="Back" className="grid size-11 place-items-center rounded-full">
          <CaretLeftIcon size={24} aria-hidden="true" />
        </button>
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">{isEdit ? "Edit order" : "Add order"}</h1>
      </header>

      <main className="flex-1 px-6 pb-10">
        <PhotoPicker photos={pickerPhotos} busy={photoBusy} error={photoError} note={photoNote} onPick={pickPhotos} onRemove={removePhoto} />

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
          value={dueOn}
          onChange={(date) => setDraft((current) => ({ ...current, dueOn: date, datePicked: true }))}
          maxPerDay={profile.max_per_day}
          counts={counts}
          countsFailed={dueCounts.isError}
          onRetryCounts={() => void dueCounts.refetch()}
          error={errors.dueOn}
        />

        <SourceChips value={draft.source} onChange={(source) => update("source", source)} />

        {showMore ? (
          <div data-more>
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
