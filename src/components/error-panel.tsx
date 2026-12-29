import { ArrowClockwiseIcon } from "@phosphor-icons/react";

import { OfflineIllustration } from "@/components/illustrations";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";

interface ErrorPanelInterface {
  title: string;
  onRetry: () => void;
}

/** What failed and Try again. */
export default function ErrorPanel({ title, onRetry }: ErrorPanelInterface) {
  return (
    <div role="alert" className="mt-8 text-center">
      <OfflineIllustration className="w-32" />
      <p className="type-section mt-4">{title}</p>
      <p className="mt-1.5 text-ink-soft">Check your connection, then try again.</p>
      <Button
        variant="secondary"
        className="mt-5"
        onClick={() => {
          haptic();
          onRetry();
        }}
      >
        <ArrowClockwiseIcon size={18} weight="bold" aria-hidden="true" />
        Try again
      </Button>
    </div>
  );
}
