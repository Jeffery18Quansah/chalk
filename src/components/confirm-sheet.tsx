import { Dialog } from "radix-ui";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";
import gsap from "gsap";

import { Button } from "@/components/ui/button";

gsap.registerPlugin(useGSAP);

interface ConfirmSheetInterface {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

/** A bottom sheet that asks before something hard to undo. Slides up; fades with reduced motion. */
export default function ConfirmSheet({ open, onOpenChange, title, description, confirmLabel, onConfirm }: ConfirmSheetInterface) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        {open && (
          <SheetContent title={title} description={description} confirmLabel={confirmLabel} onConfirm={onConfirm} onClose={() => onOpenChange(false)} />
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface SheetContentInterface {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

function SheetContent({ title, description, confirmLabel, onConfirm, onClose }: SheetContentInterface) {
  // hooks
  const ref = useRef<HTMLDivElement>(null);

  // effect
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(ref.current, { yPercent: 100, duration: 0.28, ease: "power3.out" });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.from(ref.current, { opacity: 0, duration: 0.2 });
      });
    },
    { scope: ref },
  );

  return (
    <Dialog.Content
      ref={ref}
      className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md rounded-t-sheet bg-page px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+26px)] shadow-[0_-8px_40px_rgb(0_0_0/0.18)]"
    >
      <Dialog.Title className="type-section">{title}</Dialog.Title>
      <Dialog.Description className="mt-2 text-ink-soft">{description}</Dialog.Description>
      <div className="mt-6 grid gap-2.5">
        <Button
          variant="destructive"
          className="w-full"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
        <Dialog.Close asChild>
          <Button variant="secondary" className="w-full">
            Keep it
          </Button>
        </Dialog.Close>
      </div>
    </Dialog.Content>
  );
}
