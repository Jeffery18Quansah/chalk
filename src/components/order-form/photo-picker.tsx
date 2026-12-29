import { ImageIcon, PlusIcon, XIcon } from "@phosphor-icons/react";

import { MAX_PHOTOS } from "@/lib/photo";

export interface PickerPhoto {
  key: string;
  /** Undefined while a saved photo's link is still loading. */
  url: string | undefined;
}

interface PhotoPickerInterface {
  photos: PickerPhoto[];
  busy: boolean;
  error: string | null;
  note: string | null;
  onPick: (files: File[]) => void;
  onRemove: (key: string) => void;
}

/** Up to 4 photos. No `capture`, so chat screenshots can be picked too. The first photo is the cover in lists. */
export default function PhotoPicker({ photos, busy, error, note, onPick, onRemove }: PhotoPickerInterface) {
  // variables
  const roomLeft = MAX_PHOTOS - photos.length;

  const fileInput = (
    <input
      type="file"
      accept="image/*"
      multiple
      className="sr-only"
      disabled={busy || roomLeft === 0}
      onChange={(event) => {
        const files = Array.from(event.target.files ?? []);
        if (files.length > 0) onPick(files);
        event.target.value = ""; // lets the same photo be picked again after an error
      }}
    />
  );

  return (
    <div>
      {photos.length === 0 ? (
        <label className="flex w-full cursor-pointer items-center gap-4 rounded-card bg-surface p-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-text">
          {fileInput}
          <span className="grid h-[68px] w-[60px] shrink-0 place-items-center rounded-[13px] bg-brand-soft text-brand-text">
            <ImageIcon size={28} aria-hidden="true" />
          </span>
          <span>
            <b className="block font-semibold">{busy ? "Preparing photos…" : "Add photos"}</b>
            <small className="mt-1 block text-sm text-ink-soft">Up to {MAX_PHOTOS}: pictures or chat screenshots</small>
          </span>
        </label>
      ) : (
        <>
          <ul className="grid grid-cols-4 gap-2.5" aria-label="Photos">
            {photos.map((photo, index) => (
              <li key={photo.key} className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-brand-soft">
                {photo.url ? (
                  <img src={photo.url} alt={`Photo ${index + 1}`} className="size-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="block size-full animate-pulse" />
                )}
                {index === 0 && (
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onRemove(photo.key)}
                  aria-label={`Remove photo ${index + 1}`}
                  className="group absolute top-0 right-0 grid size-11 place-items-center focus-visible:-outline-offset-4"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-black/60 text-white transition-transform group-active:scale-90">
                    <XIcon size={14} weight="bold" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
            {roomLeft > 0 && (
              <li>
                <label className="grid aspect-[4/5] cursor-pointer place-content-center justify-items-center gap-1 rounded-[14px] border-2 border-dashed border-line text-sm font-semibold text-brand-text active:bg-brand-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-text">
                  {fileInput}
                  <PlusIcon size={22} weight="bold" aria-hidden="true" />
                  {busy ? "…" : "Add"}
                </label>
              </li>
            )}
          </ul>
          <p className="mt-2.5 text-sm text-ink-soft tabular-nums">
            {photos.length} of {MAX_PHOTOS} photos · the cover shows in your lists
          </p>
        </>
      )}
      {note && <p className="mt-2 text-sm text-ink-soft">{note}</p>}
      {error && <p className="mt-2 text-sm font-semibold text-late">{error}</p>}
    </div>
  );
}
