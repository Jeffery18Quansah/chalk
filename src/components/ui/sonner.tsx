import { CheckCircleIcon, InfoIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Short toasts at the top, out of the way of the bottom bar and the thumb. Dark in light mode, light in dark mode. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="top-center"
      theme="system"
      gap={8}
      offset={{ top: "calc(env(safe-area-inset-top) + 12px)" }}
      mobileOffset={{ top: "calc(env(safe-area-inset-top) + 12px)", left: "12px", right: "12px" }}
      icons={{
        success: <CheckCircleIcon size={22} weight="fill" className="text-chalk dark:text-brand" />,
        error: <WarningCircleIcon size={22} weight="fill" className="text-[#FF8070] dark:text-[#BF3328]" />,
        info: <InfoIcon size={22} weight="fill" className="text-chalk dark:text-brand" />,
      }}
      toastOptions={{
        classNames: {
          toast: "!rounded-card !bg-ink !text-page !border-0 !font-sans !text-base !gap-3 !py-3.5 !px-4 !shadow-[0_12px_40px_rgb(30_20_28/0.28)]",
          title: "!font-semibold",
          description: "!text-page/75",
          actionButton: "!bg-white/12 !text-chalk dark:!bg-black/8 dark:!text-brand !font-semibold !rounded-full !px-3.5 !h-9 !text-sm",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
