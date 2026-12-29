import { useState } from "react";

import { Button } from "@/components/ui/button";

import StepList from "./step-list";

interface OpenInSafariPanelInterface {
  onBack: () => void;
}

/** Inside Snapchat, TikTok or Instagram: these browsers can't add Chalk to the Home Screen. */
export default function OpenInSafariPanel({ onBack }: OpenInSafariPanelInterface) {
  // state
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  // variables
  const link = window.location.origin;

  // functions
  const copyLink = () => {
    navigator.clipboard
      .writeText(link)
      .then(() => setCopyState("copied"))
      .catch(() => setCopyState("failed"));
  };

  return (
    <>
      <div className="flex-1 px-6">
        <h1 className="mt-8 font-display text-[30px] leading-tight font-bold tracking-[-0.02em]">Open in Safari</h1>
        <p className="mt-3 text-[17px] leading-[1.45] text-ink-soft">
          This app's browser can't put Chalk on your Home Screen, so reminders wouldn't reach you.
        </p>
        <StepList
          steps={[
            <>Tap ••• or the menu button at the top or bottom.</>,
            <>Choose Open in Safari or Open in browser.</>,
            <>If there's no such option, tap Copy link and paste it into Safari.</>,
          ]}
        />
        {copyState === "failed" && (
          <p className="mt-6 rounded-input bg-surface p-4 text-base break-all select-all" aria-live="polite">
            {link}
          </p>
        )}
      </div>

      <div className="grid gap-3 px-6 pt-4 pb-[calc(env(safe-area-inset-bottom)+28px)]">
        <Button className="w-full text-[17px]" onClick={copyLink}>
          {copyState === "copied" ? "Link copied" : "Copy link"}
        </Button>
        <Button variant="secondary" className="w-full" onClick={onBack}>
          Back
        </Button>
      </div>
    </>
  );
}
