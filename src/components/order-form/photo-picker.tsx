import { ImageIcon } from "@phosphor-icons/react";

interface PhotoPickerInterface {
  photoUrl: string | null;
  busy: boolean;
  error: string | null;
  onPick: (file: File) => void;
}

/** One tap to take or choose a photo. No `capture`, so a chat screenshot can be picked too. */
export default function PhotoPicker({ photoUrl, busy, error, onPick }: PhotoPickerInterface) {
  return (
    <div>
      <label className="flex w-full cursor-pointer items-center gap-3.5 rounded-card bg-surface p-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-text">
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onPick(file);
            event.target.value = ""; // lets the same photo be picked again after an error
          }}
        />
        <span className="grid h-[68px] w-[60px] shrink-0 place-items-center overflow-hidden rounded-[13px] bg-brand-soft text-brand-text">
          {photoUrl ? (
            <img src={photoUrl} alt="The order's photo" className="size-full object-cover" />
          ) : (
            <ImageIcon size={28} aria-hidden="true" />
          )}
        </span>
        <span>
          <b className="block font-semibold">{busy ? "Preparing photo…" : photoUrl ? "Change photo" : "Add photo"}</b>
          <small className="mt-0.5 block text-sm text-ink-soft">A picture or a chat screenshot</small>
        </span>
      </label>
      {error && <p className="mt-2 text-sm font-semibold text-late">{error}</p>}
    </div>
  );
}
