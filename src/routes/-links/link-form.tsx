import { useNavigate, useRouter } from "@tanstack/react-router";
import { CaretLeftIcon, TrashIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useDeleteOrderLink, usePhotoUrls, useSaveOrderLink } from "@/hooks";
import PhotoPicker from "@/components/order-form/photo-picker";
import TextField from "@/components/order-form/text-field";
import { orderLinkFormSchema } from "@/schemas/order-link";
import type { OrderLinkModel } from "@/models/order-link";
import ConfirmSheet from "@/components/confirm-sheet";
import { MAX_PHOTOS, shrinkPhoto } from "@/lib/photo";
import type { ProfileModel } from "@/models/profile";
import { Button } from "@/components/ui/button";
import { todayIn } from "@/lib/due-dates";
import { haptic } from "@/lib/haptics";
import { paths } from "@/paths";

interface LinkFormInterface {
  profile: ProfileModel;
  /** The link being edited. Leave out to add a new one. */
  link?: OrderLinkModel;
}

interface Draft {
  title: string;
  description: string;
  endsOn: string;
}

/** A photo on the form: one already saved (its storage path), or a new one waiting to upload. */
type FormPhoto = { key: string; path: string } | { key: string; blob: Blob; url: string };

/** Add link and Edit link. Everything typed stays on screen if saving fails. */
export default function LinkForm({ profile, link }: LinkFormInterface) {
  // variables
  const isMain = link?.is_main ?? false;
  const today = todayIn(profile.timezone);

  // state
  const [draft, setDraft] = useState<Draft>({ title: link?.title ?? "", description: link?.description ?? "", endsOn: link?.ends_on ?? "" });
  const [photos, setPhotos] = useState<FormPhoto[]>(() => (link?.photo_paths ?? []).map((path) => ({ key: path, path })));
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // hooks
  const savedPhotoUrls = usePhotoUrls(link?.photo_paths ?? []);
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
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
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
        changes: { title: form.title, description: form.description, ends_on: form.endsOn },
        photos: photos.map((photo) => ("path" in photo ? photo.path : photo.blob)),
      },
      {
        onError: () => haptic("warning"),
        onSuccess: () => {
          haptic("success");
          toast.success(link ? "Changes saved" : "Link added", { description: link ? undefined : "It's on. Share it from your links." });
          leave();
        },
      },
    );
  };

  const remove = () => {
    if (!link) return;
    deleteLink.mutate(link, {
      onSuccess: () => {
        toast("Link deleted", { description: "It no longer works. Orders from it are still in your list." });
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
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">{isMain ? "Main link" : link ? "Edit link" : "Add link"}</h1>
      </header>

      <main className="flex-1 px-6 pb-10">
        <PhotoPicker photos={pickerPhotos} busy={photoBusy} error={photoError} note={photoNote} onPick={pickPhotos} onRemove={removePhoto} />
        <p className="mt-2 text-sm text-ink-soft">Customers see these at the top of the link, e.g. the clothes in your promo.</p>

        {isMain ? (
          <p className="mt-6 rounded-card bg-surface p-4 text-sm leading-relaxed text-ink-soft">
            Your main link is for any order. It has no name or last day, and it can't be deleted.
          </p>
        ) : (
          <TextField
            id="title"
            label="Name"
            placeholder="December Ankara set"
            value={draft.title}
            onChange={(value) => update("title", value)}
            error={errors.title}
            autoCapitalize="sentences"
            maxLength={60}
          />
        )}

        <TextField
          id="description"
          label="What to tell customers (optional)"
          placeholder="Prices, sizes, how long it takes…"
          value={draft.description}
          onChange={(value) => update("description", value)}
          error={errors.description}
          multiline
        />

        {!isMain && (
          <>
            <TextField
              id="ends-on"
              label="Last day (optional)"
              type="date"
              min={today}
              value={draft.endsOn}
              onChange={(value) => update("endsOn", value)}
              error={errors.endsOn}
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-sm text-ink-soft">{draft.endsOn ? "The link turns off by itself after this day." : "No last day: it stays on until you turn it off."}</p>
              {draft.endsOn && (
                <button type="button" onClick={() => update("endsOn", "")} className="h-11 shrink-0 font-semibold text-brand-text">
                  No last day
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
        description="It stops working straight away. Orders that came through it stay in your list."
        confirmLabel="Delete link"
        onConfirm={remove}
      />
    </div>
  );
}
