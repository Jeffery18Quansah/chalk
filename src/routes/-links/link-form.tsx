import { useNavigate, useRouter } from "@tanstack/react-router";
import { CaretLeftIcon, PlusIcon, TrashIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useDeleteOrderLink, usePayoutAccount, usePhotoUrls, useSaveOrderLink } from "@/hooks";
import PhotoPicker from "@/components/order-form/photo-picker";
import TextField from "@/components/order-form/text-field";
import { MAX_LINK_ITEMS, orderLinkFormSchema } from "@/schemas/order-link";
import type { OrderLinkModel } from "@/models/order-link";
import ConfirmSheet from "@/components/confirm-sheet";
import { MAX_PHOTOS, shrinkPhoto } from "@/lib/photo";
import type { ProfileModel } from "@/models/profile";
import { Button } from "@/components/ui/button";
import { minorToInputText } from "@/lib/money";
import { todayIn } from "@/lib/due-dates";
import { findTrade } from "@/lib/trades";
import { haptic } from "@/lib/haptics";
import { paths } from "@/paths";

interface LinkFormInterface {
  profile: ProfileModel;
  /** The link being edited. Leave out to add a new one. */
  link?: OrderLinkModel;
  /** A new link's starting amounts: the main link's. */
  startingAmounts?: Pick<OrderLinkModel, "deposit_minor" | "rush_fee_minor">;
}

interface DraftItem {
  id: string;
  name: string;
  price: string;
}

interface Draft {
  title: string;
  description: string;
  endsOn: string;
  items: DraftItem[];
  deposit: string;
  rushFee: string;
}

/** A photo on the form: one already saved (its storage path), or a new one waiting to upload. */
type FormPhoto = { key: string; path: string } | { key: string; blob: Blob; url: string };

/** Add link and Edit link. Everything typed stays on screen if saving fails. */
export default function LinkForm({ profile, link, startingAmounts }: LinkFormInterface) {
  // variables
  const isMain = link?.is_main ?? false;
  const today = todayIn(profile.timezone);
  const trade = findTrade(profile.trade ?? "other");

  // state
  const [draft, setDraft] = useState<Draft>({
    title: link?.title ?? "",
    description: link?.description ?? "",
    endsOn: link?.ends_on ?? "",
    items: (link?.items ?? []).map((item) => ({ id: item.id, name: item.name, price: minorToInputText(item.price_minor) })),
    deposit: minorToInputText((link ?? startingAmounts)?.deposit_minor ?? null),
    rushFee: minorToInputText((link ?? startingAmounts)?.rush_fee_minor ?? null),
  });
  const [photos, setPhotos] = useState<FormPhoto[]>(() => (link?.photo_paths ?? []).map((path) => ({ key: path, path })));
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // hooks
  const savedPhotoUrls = usePhotoUrls(link?.photo_paths ?? []);
  const payoutAccount = usePayoutAccount();
  const latestPhotos = useRef(photos);
  const saveLink = useSaveOrderLink();
  const deleteLink = useDeleteOrderLink();

  // routes or navigation
  const navigate = useNavigate();
  const router = useRouter();

  // variables
  const parsed = orderLinkFormSchema(today, isMain).safeParse(draft);
  const errors: Record<string, string> = {};
  if (showErrors && !parsed.success) {
    for (const issue of parsed.error.issues) errors[issue.path.join(".")] ??= issue.message; // e.g. "items.0.price"
  }
  const pickerPhotos = photos.map((photo) => ({ key: photo.key, url: "url" in photo ? photo.url : savedPhotoUrls.data?.[photo.path] }));
  const busy = saveLink.isPending || deleteLink.isPending;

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

  // functions
  // Back to the links list, without adding it to the history a second time (see order-form.tsx).
  const leave = () => {
    if (router.history.canGoBack()) return router.history.back();
    void navigate({ to: paths.links.list, replace: true });
  };

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const changeItem = (index: number, changes: Partial<DraftItem>) =>
    setDraft((current) => ({ ...current, items: current.items.map((item, i) => (i === index ? { ...item, ...changes } : item)) }));

  const addItem = () => {
    haptic();
    setDraft((current) => ({ ...current, items: [...current.items, { id: crypto.randomUUID(), name: "", price: "" }] }));
  };

  const removeItem = (index: number) => {
    haptic();
    setDraft((current) => ({ ...current, items: current.items.filter((_, i) => i !== index) }));
  };

  const pickPhotos = (files: File[]) => {
    const room = MAX_PHOTOS - photos.length;
    const chosen = files.slice(0, room);
    setPhotoBusy(true);
    setPhotoError(null);
    setPhotoNote(files.length > room ? `Only ${MAX_PHOTOS} photos fit on a link, so the first ${room} were added.` : null);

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
      return;
    }

    const form = parsed.data;
    saveLink.mutate(
      {
        link,
        changes: {
          title: form.title,
          description: form.description,
          ends_on: form.endsOn,
          items: form.items.map((item) => ({ id: item.id, name: item.name, price_minor: item.price })),
          deposit_minor: form.deposit,
          rush_fee_minor: form.rushFee,
        },
        photos: photos.map((photo) => ("path" in photo ? photo.path : photo.blob)),
      },
      {
        onError: () => haptic("warning"),
        onSuccess: () => {
          haptic("success");
          toast.success(link ? "Changes saved" : "Link added", { description: link ? undefined : "Tap Share to send it to customers." });
          leave();
        },
      },
    );
  };

  const remove = () => {
    if (!link) return;
    deleteLink.mutate(link, {
      onSuccess: () => {
        toast("Link deleted", { description: "Orders you already have are still there." });
        leave();
      },
      onError: (error) => {
        haptic("warning");
        toast.error("Couldn't delete it", { description: error.message });
      },
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center gap-1.5 px-3.5 pt-[calc(env(safe-area-inset-top)+20px)] pb-4">
        <button type="button" onClick={leave} aria-label="Back" className="grid size-11 place-items-center rounded-full">
          <CaretLeftIcon size={24} aria-hidden="true" />
        </button>
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">{isMain ? "Main link" : link ? "Edit link" : "New link"}</h1>
      </header>

      <main className="flex-1 px-6 pb-10">
        <PhotoPicker photos={pickerPhotos} busy={photoBusy} error={photoError} note={photoNote} onPick={pickPhotos} onRemove={removePhoto} />
        <p className="mt-2 text-sm text-ink-soft">Customers see these photos when they open the link.</p>

        {isMain ? (
          <p className="mt-6 rounded-card bg-surface p-4 text-sm leading-relaxed text-ink-soft">
            This is your link for any order. It can't be deleted.
          </p>
        ) : (
          <TextField
            id="title"
            label="Link name"
            placeholder={trade.examples.linkName}
            value={draft.title}
            onChange={(value) => update("title", value)}
            error={errors.title}
            autoCapitalize="sentences"
            maxLength={60}
          />
        )}

        <TextField
          id="description"
          label="Message to customers (optional)"
          placeholder={trade.examples.message}
          value={draft.description}
          onChange={(value) => update("description", value)}
          error={errors.description}
          multiline
        />

        <section className="mt-8">
          <h2 className="text-[15px] font-semibold">{trade.itemsLabel} (optional)</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            Add what customers can order, with a price for each. They pick what they want and see the total.
          </p>
          {draft.items.length > 0 && (
            <ul className="mt-3 grid gap-2.5">
              {draft.items.map((item, index) => {
                const nameError = errors[`items.${index}.name`];
                const priceError = errors[`items.${index}.price`];
                return (
                  <li key={item.id}>
                    <div className="grid grid-cols-[1fr_104px_44px] items-center gap-2">
                      <input
                        aria-label={`Item ${index + 1}`}
                        placeholder={trade.examples.item}
                        value={item.name}
                        maxLength={40}
                        autoCapitalize="sentences"
                        onChange={(event) => changeItem(index, { name: event.target.value })}
                        aria-invalid={Boolean(nameError)}
                        className="h-[52px] w-full min-w-0 rounded-input bg-surface px-4 text-[17px] placeholder:text-ink-faint aria-[invalid=true]:inset-ring-2 aria-[invalid=true]:inset-ring-late"
                      />
                      <input
                        aria-label={`Price of item ${index + 1} (GH₵)`}
                        placeholder="GH₵"
                        inputMode="decimal"
                        value={item.price}
                        onChange={(event) => changeItem(index, { price: event.target.value })}
                        aria-invalid={Boolean(priceError)}
                        className="h-[52px] w-full min-w-0 rounded-input bg-surface px-4 text-[17px] tabular-nums placeholder:text-ink-faint aria-[invalid=true]:inset-ring-2 aria-[invalid=true]:inset-ring-late"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        aria-label={`Remove item ${index + 1}`}
                        className="grid size-11 place-items-center rounded-full text-ink-soft"
                      >
                        <XIcon size={18} weight="bold" aria-hidden="true" />
                      </button>
                    </div>
                    {(nameError || priceError) && <p className="mt-1.5 text-sm font-semibold text-late">{nameError ?? priceError}</p>}
                  </li>
                );
              })}
            </ul>
          )}
          {draft.items.length < MAX_LINK_ITEMS && (
            <button type="button" onClick={addItem} className="mt-2 flex h-11 items-center gap-1.5 font-semibold text-brand-text">
              <PlusIcon size={18} weight="bold" aria-hidden="true" />
              {draft.items.length === 0 ? "Add items" : "Add another item"}
            </button>
          )}
        </section>

        <section className="mt-8">
          <h2 className="text-[15px] font-semibold">Payments (optional)</h2>
          <div className="grid grid-cols-2 gap-3">
            <TextField
              id="deposit"
              label="Pay to book (GH₵)"
              inputMode="decimal"
              placeholder="None"
              value={draft.deposit}
              onChange={(value) => update("deposit", value)}
              error={errors.deposit}
            />
            <TextField
              id="rush-fee"
              label="Rush fee (GH₵)"
              inputMode="decimal"
              placeholder="None"
              value={draft.rushFee}
              onChange={(value) => update("rushFee", value)}
              error={errors.rushFee}
            />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Pay to book is what customers pay up front. The rush fee is added when they need it sooner. Leave empty if you don't charge it.
          </p>
          {draft.deposit.trim() !== "" && payoutAccount.isSuccess && !payoutAccount.data && (
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Customers will be told you'll share how to pay. To let them pay in the app, add your account in Settings.
            </p>
          )}
        </section>

        {!isMain && (
          <>
            <TextField
              id="ends-on"
              label="End date (optional)"
              type="date"
              min={today}
              value={draft.endsOn}
              onChange={(value) => update("endsOn", value)}
              error={errors.endsOn}
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-sm text-ink-soft">{draft.endsOn ? "The link closes after this day." : "No end date. It stays on until you switch it off."}</p>
              {draft.endsOn && (
                <button type="button" onClick={() => update("endsOn", "")} className="h-11 shrink-0 font-semibold text-brand-text">
                  Remove date
                </button>
              )}
            </div>
          </>
        )}

        {link && !isMain && (
          <Button variant="ghost" className="mt-8 w-full text-late" onClick={() => setConfirmDelete(true)} disabled={busy}>
            <TrashIcon size={20} aria-hidden="true" />
            Delete link
          </Button>
        )}
      </main>

      <div className="sticky bottom-0 grid gap-3 border-t border-line bg-page px-6 pt-4 pb-[calc(env(safe-area-inset-bottom)+28px)]">
        {saveLink.isError && (
          <div role="alert" className="rounded-card bg-late-soft p-4 text-late">
            <p className="font-semibold">Couldn't save. Everything you typed is still here.</p>
            <p className="mt-1 text-sm break-words">{saveLink.error.message}</p>
          </div>
        )}
        <Button className="w-full text-[17px]" onClick={submit} disabled={busy || photoBusy}>
          {saveLink.isPending ? "Saving…" : saveLink.isError ? "Try again" : link ? "Save changes" : "Add link"}
        </Button>
      </div>

      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this link?"
        description="Customers won't be able to use it. Orders you already have stay."
        confirmLabel="Delete link"
        onConfirm={remove}
      />
    </div>
  );
}
