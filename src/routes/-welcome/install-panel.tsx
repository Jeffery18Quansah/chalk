import { ExportIcon, PlusSquareIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

import StepList from "./step-list";

interface InstallPanelInterface {
  onBack: () => void;
  onContinueInBrowser: () => void;
}

/** iPhone browser: add to the Home Screen before setup, or reminders can't reach the phone. */
export default function InstallPanel({ onBack, onContinueInBrowser }: InstallPanelInterface) {
  return (
    <>
      <div className="flex-1 px-6">
        <h1 className="mt-8 font-display text-[30px] leading-tight font-bold tracking-[-0.02em]">
          Add Chalk to your Home Screen
        </h1>
        <p className="mt-3 text-[17px] leading-[1.45] text-ink-soft">
          Reminders only reach you once Chalk is on your Home Screen. Do this before adding orders.
        </p>
        <StepList
          steps={[
            <>
              Tap Share <ExportIcon size={20} className="inline align-[-4px] text-brand-text" aria-label="the Share icon" />.
              If you can't see it, tap ••• first.
            </>,
            <>
              Tap Add to Home Screen{" "}
              <PlusSquareIcon size={20} className="inline align-[-4px] text-brand-text" aria-label="the Add icon" />, then Add.
            </>,
            <>Open Chalk from your Home Screen and continue there.</>,
          ]}
        />
      </div>

      <div className="grid gap-3 px-6 pt-4 pb-[calc(env(safe-area-inset-bottom)+28px)]">
        <Button variant="secondary" className="w-full" onClick={onBack}>
          Back
        </Button>
        <Button variant="ghost" size="sm" className="w-full text-sm" onClick={onContinueInBrowser}>
          Continue in the browser instead
        </Button>
        <p className="text-center text-sm text-ink-soft">Orders added in the browser won't appear in the Home Screen app.</p>
      </div>
    </>
  );
}
