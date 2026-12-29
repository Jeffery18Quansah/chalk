import type { ReactNode } from "react";

interface StepListInterface {
  steps: ReactNode[];
}

/** Numbered instructions, used by both install panels. */
export default function StepList({ steps }: StepListInterface) {
  return (
    <ol className="mt-5 grid gap-2.5">
      {steps.map((step, index) => (
        <li key={index} className="flex items-center gap-3.5 rounded-card bg-surface p-3.5 text-base">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand-text tabular-nums">
            {index + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}
