import type { ReactNode } from "react";

interface EmptyStateInterface {
  illustration: ReactNode;
  title: string;
  line?: string;
  action?: ReactNode;
}

/** One drawing, one line and the button that fixes it (DESIGN.md: "Empty"). */
export default function EmptyState({ illustration, title, line, action }: EmptyStateInterface) {
  return (
    <div className="mt-12 text-center">
      {illustration}
      <p className="type-section mt-6">{title}</p>
      {line && <p className="mx-auto mt-2 max-w-72 leading-relaxed text-ink-soft">{line}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}
