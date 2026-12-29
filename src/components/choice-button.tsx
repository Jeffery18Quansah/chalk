import type { ComponentProps } from "react";

import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

interface ChoiceButtonInterface extends ComponentProps<"button"> {
  selected: boolean;
  /** Classes used only while selected, to replace the default brand outline (e.g. rush yellow). */
  selectedClassName?: string;
}

/** A tile or chip you pick from a set. Says it's selected with aria-pressed, not colour alone. */
export default function ChoiceButton({ selected, selectedClassName, className, onClick, ...props }: ChoiceButtonInterface) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={(event) => {
        if (!selected) haptic();
        onClick?.(event);
      }}
      className={cn(
        "min-h-11 bg-surface font-semibold transition-[transform,background-color,box-shadow,color] duration-150 active:scale-[0.96]",
        className,
        selected && (selectedClassName ?? "bg-brand-soft text-brand-text inset-ring-2 inset-ring-brand-text"),
      )}
      {...props}
    />
  );
}
