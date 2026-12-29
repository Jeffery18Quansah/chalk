import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

interface ChoiceButtonInterface extends ComponentProps<"button"> {
  selected: boolean;
  /** Classes used only while selected, to replace the default brand outline (e.g. rush yellow). */
  selectedClassName?: string;
}

/** A tile or chip you pick from a set. Says it's selected with aria-pressed, not colour alone. */
export default function ChoiceButton({ selected, selectedClassName, className, ...props }: ChoiceButtonInterface) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "min-h-11 bg-surface font-semibold",
        className,
        selected && (selectedClassName ?? "bg-brand-soft text-brand-text inset-ring-2 inset-ring-brand-text"),
      )}
      {...props}
    />
  );
}
