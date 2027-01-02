import { MinusIcon, PlusIcon } from "@phosphor-icons/react";

import { MAX_QUANTITY, type LinkItem } from "../../supabase/functions/_shared/order-link-rules";
import { formatMoney } from "@/lib/format";
import { haptic } from "@/lib/haptics";

interface ItemPickerInterface {
  items: LinkItem[];
  /** How many of each item, by item id. */
  quantities: Record<string, number>;
  onChange: (quantities: Record<string, number>) => void;
  error?: string;
}

/** The link's items with their prices. The customer taps + and − to choose how many of each. */
export default function ItemPicker({ items, quantities, onChange, error }: ItemPickerInterface) {
  // functions
  const change = (id: string, by: number) => {
    const next = Math.min(MAX_QUANTITY, Math.max(0, (quantities[id] ?? 0) + by));
    haptic();
    onChange({ ...quantities, [id]: next });
  };

  return (
    <fieldset className="mt-6" data-error={error ? true : undefined} aria-describedby={error ? "items-error" : undefined}>
      <legend className="mb-2.5 block text-[15px] font-semibold">What would you like?</legend>
      <ul className="grid gap-2">
        {items.map((item) => {
          const count = quantities[item.id] ?? 0;
          return (
            <li
              key={item.id}
              className={`flex min-h-16 items-center gap-3 rounded-input px-4 py-2.5 ${count > 0 ? "bg-brand-soft inset-ring-2 inset-ring-brand-text" : "bg-surface"}`}
            >
              <span className="min-w-0 flex-1">
                <b className="block font-semibold break-words">{item.name}</b>
                <small className="block text-sm text-ink-soft tabular-nums">{formatMoney(item.price_minor)}</small>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                {count > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => change(item.id, -1)}
                      aria-label={`One less ${item.name}`}
                      className="grid size-11 place-items-center rounded-full bg-page active:scale-90"
                    >
                      <MinusIcon size={18} weight="bold" aria-hidden="true" />
                    </button>
                    <span aria-live="polite" className="w-7 text-center text-lg font-bold tabular-nums">
                      {count}
                    </span>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => change(item.id, 1)}
                  disabled={count >= MAX_QUANTITY}
                  aria-label={count > 0 ? `One more ${item.name}` : `Add ${item.name}`}
                  className="grid size-11 place-items-center rounded-full bg-action text-action-ink active:scale-90 disabled:opacity-40"
                >
                  <PlusIcon size={18} weight="bold" aria-hidden="true" />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {error && (
        <p id="items-error" className="mt-2.5 text-sm font-semibold text-late">
          {error}
        </p>
      )}
    </fieldset>
  );
}
