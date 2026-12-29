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
    <div className="mt-8 text-center">
      {illustration}
      <p className="type-section mt-4">{title}</p>
      {line && <p className="mx-auto mt-1.5 max-w-72 text-ink-soft">{line}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
