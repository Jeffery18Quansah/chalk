import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CaretLeftIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import { useRef, useState } from "react";
import gsap from "gsap";

import { TradeDrawing } from "@/components/trade-drawing";
import ChoiceButton from "@/components/choice-button";
import { findTrade, trades, type TradeId } from "@/lib/trades";
import { setupFormSchema } from "@/schemas/setup";
import { Button } from "@/components/ui/button";
import { skipIfSetUp } from "@/lib/guards";
import { useSaveSetup } from "@/hooks";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { paths } from "@/paths";

gsap.registerPlugin(useGSAP);

export const Route = createFileRoute("/setup")({
  beforeLoad: ({ context }) => skipIfSetUp(context.queryClient),
  component: SetupPage,
});

function SetupPage() {
  // state
  const [tradeId, setTradeId] = useState<TradeId | null>(null);
  const [daysChoice, setDaysChoice] = useState<number | "other">(5);
  const [otherDays, setOtherDays] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  // hooks
  const scope = useRef<HTMLDivElement>(null);
  const saveSetup = useSaveSetup();

  // routes or navigation
  const navigate = useNavigate();

  // variables
  const trade = tradeId ? findTrade(tradeId) : null;
  const usualDays = daysChoice === "other" ? Number(otherDays) : daysChoice;
  const parsed = setupFormSchema.safeParse({ tradeId, usualDays });
  const daysError = parsed.success ? null : parsed.error.issues.find((issue) => issue.path[0] === "usualDays")?.message;

  // effect
  useGSAP(
    () => {
      if (!tradeId) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-days]", { y: 10, opacity: 0, duration: 0.25, ease: "power2.out" });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.from("[data-days]", { opacity: 0, duration: 0.2 });
      });
    },
    // Only animate when the days first appear, not on every trade change.
    { scope, dependencies: [tradeId !== null] },
  );

  // functions
  const chooseTrade = (id: TradeId) => {
    setTradeId(id);
    setDaysChoice(findTrade(id).usualDays);
    setOtherDays("");
  };

  const save = () => {
    if (!parsed.success) {
      haptic("warning");
      return setShowErrors(true);
    }

    saveSetup.mutate(parsed.data, {
      onError: () => haptic("warning"),
      onSuccess: () => {
        haptic("success");
        void navigate({ to: paths.today, replace: true });
      },
    });
  };

  return (
    <div ref={scope} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center gap-1.5 px-3 pt-[calc(env(safe-area-inset-top)+20px)] pb-2">
        <Link to={paths.welcome} aria-label="Back" className="grid size-11 place-items-center rounded-full">
          <CaretLeftIcon size={24} aria-hidden="true" />
        </Link>
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">What do you make?</h1>
      </header>

      <main className="flex-1 px-5">
        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="What do you make?">
          {trades.map((item) => {
            const isSelected = item.id === tradeId;

            return (
              <ChoiceButton
                key={item.id}
                selected={isSelected}
                onClick={() => chooseTrade(item.id)}
                className={cn(
                  "grid justify-items-center gap-2 rounded-card px-2.5 pt-3.5 pb-3 text-base",
                  item.id === "other" && "col-span-2 p-[15px]",
                )}
              >
                {item.id !== "other" && <TradeDrawing tradeId={item.id} className="size-[62px]" />}
                {item.label}
              </ChoiceButton>
            );
          })}
        </div>

        {trade && (
          <fieldset data-days className="mt-[18px]">
            <legend className="mb-2 text-[15px] font-semibold">How long does an order usually take?</legend>
            <div className="grid grid-cols-4 gap-2">
              {trade.dayChoices.map((days) => (
                <ChoiceButton
                  key={days}
                  selected={daysChoice === days}
                  onClick={() => setDaysChoice(days)}
                  className="min-h-12 rounded-input py-2 text-[15px] tabular-nums"
                >
                  {days} days
                </ChoiceButton>
              ))}
              <ChoiceButton
                selected={daysChoice === "other"}
                onClick={() => setDaysChoice("other")}
                className="min-h-12 rounded-input py-2 text-[15px]"
              >
                Other
              </ChoiceButton>
            </div>

            {daysChoice === "other" && (
              <div className="mt-3">
                <label htmlFor="other-days" className="mb-2 block text-[15px] font-semibold">
                  Number of days
                </label>
                <input
                  id="other-days"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={365}
                  autoFocus
                  value={otherDays}
                  onChange={(event) => setOtherDays(event.target.value)}
                  aria-invalid={showErrors && Boolean(daysError)}
                  aria-describedby={showErrors && daysError ? "other-days-error" : undefined}
                  className="h-[52px] w-full rounded-input bg-surface px-4 text-[17px] tabular-nums placeholder:text-ink-faint"
                  placeholder="e.g. 10"
                />
              </div>
            )}

            {showErrors && daysError && (
              <p id="other-days-error" className="mt-2 text-sm font-semibold text-late">
                {daysError}
              </p>
            )}
            <p className="mt-2 text-sm text-ink-soft">You can change this and your working days later in Settings.</p>
          </fieldset>
        )}
      </main>

      <div className="grid gap-2.5 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+26px)]">
        {saveSetup.isError && (
          <div role="alert" className="rounded-card bg-late-soft p-4 text-late">
            <p className="font-semibold">Couldn't save. Check your connection and try again.</p>
            <p className="mt-1 text-sm break-words">{saveSetup.error.message}</p>
          </div>
        )}
        <Button className="w-full text-[17px]" onClick={save} disabled={!tradeId || saveSetup.isPending}>
          {saveSetup.isPending ? "Saving…" : saveSetup.isError ? "Try again" : "Continue"}
        </Button>
      </div>
    </div>
  );
}
