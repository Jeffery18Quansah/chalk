import { PlusIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { paths } from "@/paths";

interface AddOrderButtonInterface {
  /** On the coloured Today header the button is light; on a plain page it's the brand colour. */
  onBrand?: boolean;
}

/** The round + in the top-right of Today and Orders that opens Add order. */
export default function AddOrderButton({ onBrand = false }: AddOrderButtonInterface) {
  return (
    <Link
      to={paths.orders.add}
      aria-label="Add order"
      onClick={() => haptic()}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full transition-transform duration-150 active:scale-90",
        onBrand ? "bg-white text-brand focus-visible:outline-white" : "bg-action text-action-ink active:bg-brand-deep active:text-white",
      )}
    >
      <PlusIcon size={22} weight="bold" aria-hidden="true" />
    </Link>
  );
}
