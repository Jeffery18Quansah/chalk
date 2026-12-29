import { BellRingingIcon, PaperPlaneTiltIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { usePushStatus, useSendTestPush, useTurnOffPush, useTurnOnPush } from "@/hooks";
import { BellIllustration } from "@/components/illustrations";
import type { PushTestResult } from "@/services/push";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";

const testMessages: Record<Exclude<PushTestResult, "sent">, string> = {
  not_registered: "This phone isn't linked on the server. Turn notifications off, then on again.",
  expired: "This phone's notification link expired. Turn notifications off, then on again.",
  keys_mismatch: "The server's keys don't match this app's. The VAPID public key in .env.local must match the one in Supabase secrets.",
  keys_missing: "The server has no notification keys yet. Add VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Supabase secrets.",
  failed: "The push service didn't accept the test.",
};

/** Turn notifications on for this phone, and send a test to check they arrive. */
export default function NotificationsSection() {
  // state
  const [problem, setProblem] = useState<string | null>(null);

  // hooks
  const status = usePushStatus();
  const turnOn = useTurnOnPush();
  const turnOff = useTurnOffPush();
  const sendTest = useSendTestPush();

  // functions
  const enable = () => {
    haptic();
    setProblem(null);
    turnOn.mutate(undefined, {
      onSuccess: (permission) => {
        if (permission === "granted") {
          haptic("success");
          toast.success("Notifications are on");
        } else {
          setProblem("Chalk wasn't allowed to send notifications.");
        }
      },
      onError: (error) => {
        haptic("warning");
        setProblem(error.message);
      },
    });
  };

  const test = () => {
    haptic();
    setProblem(null);
    sendTest.mutate(undefined, {
      onSuccess: ({ result, detail }) => {
        if (result === "sent") {
          haptic("success");
          toast.success("Test sent", { description: "It should arrive in a few seconds. Try it with Chalk closed too." });
          return;
        }
        haptic("warning");
        setProblem([testMessages[result], detail].filter(Boolean).join(" "));
      },
      onError: (error) => {
        haptic("warning");
        setProblem(error.message);
      },
    });
  };

  const disable = () => {
    haptic();
    setProblem(null);
    turnOff.mutate(undefined, { onSuccess: () => toast("Notifications are off for this phone") });
  };

  return (
    <section>
      <h2 className="type-section mt-10">Notifications</h2>

      <div className="mt-4 rounded-card bg-surface p-5">
        {status.isPending && <div aria-hidden="true" className="h-16 animate-pulse rounded-input bg-line" />}

        {status.data === "needs_install" && (
          <p className="text-ink-soft">Add Chalk to your Home Screen first. iPhone only sends notifications to apps opened from there.</p>
        )}
        {status.data === "unsupported" && <p className="text-ink-soft">This browser can't show notifications.</p>}
        {status.data === "not_configured" && <p className="text-ink-soft">Notifications aren't set up in this version yet.</p>}
        {status.data === "blocked" && (
          <p className="text-ink-soft">
            Notifications are blocked. To allow them, open the iPhone's Settings, then Notifications, then Chalk.
          </p>
        )}

        {status.data === "off" && (
          <div className="text-center">
            <BellIllustration className="w-28" />
            <p className="mt-5 font-semibold">A morning list of what's due, and an evening nudge</p>
            <p className="mt-1.5 text-sm text-ink-soft">So no order is forgotten or late.</p>
            <Button className="mt-6 w-full" onClick={enable} disabled={turnOn.isPending}>
              <BellRingingIcon size={20} aria-hidden="true" />
              {turnOn.isPending ? "Turning on…" : "Turn on notifications"}
            </Button>
          </div>
        )}

        {status.data === "on" && (
          <div>
            <p className="flex items-center gap-2 font-semibold">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-brand-text" />
              On for this phone
            </p>
            <Button variant="outline" className="mt-3 w-full" onClick={test} disabled={sendTest.isPending}>
              <PaperPlaneTiltIcon size={20} aria-hidden="true" />
              {sendTest.isPending ? "Sending…" : "Send a test"}
            </Button>
            <Button variant="ghost" size="sm" className="mt-1 w-full text-ink-soft" onClick={disable} disabled={turnOff.isPending}>
              Turn off for this phone
            </Button>
          </div>
        )}

        {problem && (
          <p role="alert" className="mt-3 rounded-input bg-late-soft p-3 text-sm break-words text-late">
            {problem}
          </p>
        )}
      </div>
    </section>
  );
}
