import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CaretLeftIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import { toast } from "sonner";
import gsap from "gsap";

import type { OrderSource, OrderSpeed } from "@/models/order";
import { readyByChoices, todayIn } from "@/lib/due-dates";
import ChoiceButton from "@/components/choice-button";
import { addOrderFormSchema } from "@/schemas/order";
import { useCreateOrder, useDueCounts } from "@/hooks";
import type { ProfileModel } from "@/models/profile";
import { Button } from "@/components/ui/button";
import { shrinkPhoto } from "@/lib/photo";
import { paths } from "@/paths";

import ReadyByPicker from "./ready-by-picker";
import SourceChips from "./source-chips";
import PhotoPicker from "./photo-picker";
import TextField from "./text-field";

gsap.registerPlugin(useGSAP);

interface AddOrderFormInterface {
  profile: ProfileModel;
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

export default function AddOrderForm({ profile }: AddOrderFormInterface) {
  // variables
  const today = todayIn(profile.timezone);
  const choicesFor = (speed: OrderSpeed) =>
    readyByChoices({ speed, today, usualDays: profile.usual_days, workingDays: profile.working_days });

  // state
  const [draft, setDraft] = useState<Draft>(() => ({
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
  }));
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  // hooks
  const scope = useRef<HTMLDivElement>(null);
  const dueCounts = useDueCounts(today);
  const createOrder = useCreateOrder();

  // routes or navigation
  const navigate = useNavigate();

  // variables
  const choices = choicesFor(draft.speed);
  const parsed = addOrderFormSchema.safeParse({ ...draft, source: draft.source ?? "other" });
  const errors: Record<string, string> = {};
  if (showErrors && !parsed.success) {
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  }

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
      .then((blob) => setPhoto({ blob, url: URL.createObjectURL(blob) }))
      .catch((error: Error) => setPhotoError(error.message))
      .finally(() => setPhotoBusy(false));
  };

  const save = () => {
    if (!parsed.success) {
      setShowErrors(true);
      if (parsed.error.issues.some((issue) => moreFields.includes(String(issue.path[0])))) setShowMore(true);
      return;
    }

    const form = parsed.data;
    createOrder.mutate(
      {
        photo: photo?.blob ?? null,
        order: {
          customer_name: form.customerName,
          item: form.item,
          speed: form.speed,
          source: form.source,
          ordered_on: today,
          due_on: form.dueOn,
          phone: form.phone,
          details: form.details,
          notes: form.notes,
          price_minor: form.price,
          paid_minor: form.paid,
        },
      },
      {
        onSuccess: () => {
          toast("Order saved");
          void navigate({ to: paths.today, replace: true });
        },
      },
    );
  };

  return (
    <div ref={scope} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center gap-1.5 px-3 pt-[calc(env(safe-area-inset-top)+20px)] pb-2">
        <Link to={paths.today} aria-label="Back" className="grid size-11 place-items-center rounded-full">
          <CaretLeftIcon size={24} aria-hidden="true" />
        </Link>
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">Add order</h1>
      </header>

      <main className="flex-1 px-5 pb-4">
        <PhotoPicker photoUrl={photo?.url ?? null} busy={photoBusy} error={photoError} onPick={pickPhoto} />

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

        <fieldset className="mt-[18px]">
          <legend className="mb-2 block text-[15px] font-semibold">How fast?</legend>
          <div className="grid grid-cols-2 gap-2">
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
          counts={dueCounts.data}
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
            <div className="grid grid-cols-2 gap-2">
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
          <button type="button" onClick={() => setShowMore(true)} className="mt-2.5 h-11 font-semibold text-brand-text">
            Add details, price or phone
          </button>
        )}
      </main>

      <div className="sticky bottom-0 grid gap-2.5 bg-page px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+26px)]">
        {createOrder.isError && (
          <div role="alert" className="rounded-card bg-late-soft p-4 text-late">
            <p className="font-semibold">Couldn't save. Everything you typed is still here.</p>
            <p className="mt-1 text-sm break-words">{createOrder.error.message}</p>
          </div>
        )}
        <Button className="w-full text-[17px]" onClick={save} disabled={createOrder.isPending || photoBusy}>
          {createOrder.isPending ? "Saving…" : createOrder.isError ? "Try again" : "Save order"}
        </Button>
      </div>
    </div>
  );
}
