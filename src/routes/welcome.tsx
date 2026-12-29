import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useGSAP } from "@gsap/react";
import { useRef, useState } from "react";
import gsap from "gsap";

import logoOnBrand from "@/assets/chalk-horizontal-on-plum.svg";
import { WelcomeShelf } from "@/components/trade-drawing";
import { readInstallState } from "@/lib/device";
import { Button } from "@/components/ui/button";
import { skipIfSetUp } from "@/lib/guards";
import { paths } from "@/paths";

import OpenInSafariPanel from "./-welcome/open-in-safari-panel";
import InstallPanel from "./-welcome/install-panel";

gsap.registerPlugin(useGSAP);

export const Route = createFileRoute("/welcome")({
  beforeLoad: ({ context }) => skipIfSetUp(context.queryClient),
  component: WelcomePage,
});

type Step = "intro" | "install" | "open_in_safari";

function WelcomePage() {
  // state
  const [step, setStep] = useState<Step>("intro");
  const [installState] = useState(readInstallState);

  // hooks
  const scope = useRef<HTMLDivElement>(null);

  // routes or navigation
  const navigate = useNavigate();

  // effect
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (step === "intro") {
          gsap.from("[data-shelf-item]", { y: 18, opacity: 0, duration: 0.3, stagger: 0.08, ease: "power2.out" });
        }
        gsap.from("[data-panel]", { y: 12, opacity: 0, duration: 0.25, ease: "power2.out" });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.from("[data-panel]", { opacity: 0, duration: 0.2 });
      });
    },
    { scope, dependencies: [step] },
  );

  // functions
  const getStarted = () => {
    if (installState === "needs_install") return setStep("install");
    if (installState === "in_app_browser") return setStep("open_in_safari");
    void navigate({ to: paths.setup });
  };

  return (
    <div ref={scope} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="bg-brand px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-[22px]">
        <div className="flex h-11 items-center">
          <img src={logoOnBrand} alt="Chalk" className="-ml-1 h-10 w-auto" />
        </div>
        {step === "intro" && (
          <div className="mt-4">
            <WelcomeShelf />
          </div>
        )}
      </header>

      <div key={step} data-panel className="flex flex-1 flex-col">
        {step === "intro" && (
          <>
            <div className="flex-1 px-5">
              <h1 className="mt-[26px] mb-2.5 font-display text-[33px] leading-tight font-bold tracking-[-0.02em]">
                Never miss a delivery date
              </h1>
              <p className="text-[17px] leading-[1.45] text-ink-soft">
                Add an order when it comes in. Chalk reminds you before it's due.
              </p>
            </div>
            <div className="grid gap-2.5 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+26px)]">
              <Button className="w-full text-[17px]" onClick={getStarted}>
                Get started
              </Button>
            </div>
          </>
        )}

        {step === "install" && (
          <InstallPanel onBack={() => setStep("intro")} onContinueInBrowser={() => void navigate({ to: paths.setup })} />
        )}

        {step === "open_in_safari" && <OpenInSafariPanel onBack={() => setStep("intro")} />}
      </div>
    </div>
  );
}
