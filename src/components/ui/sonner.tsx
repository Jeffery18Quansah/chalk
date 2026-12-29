import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Short toasts at the top, out of the way of the bottom bar. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="top-center"
      theme="system"
      offset={{ top: "calc(env(safe-area-inset-top) + 12px)" }}
      toastOptions={{
        classNames: {
          toast: "!rounded-card !bg-ink !text-page !border-0 !font-sans !text-base",
          actionButton: "!bg-transparent !text-chalk !font-semibold",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
