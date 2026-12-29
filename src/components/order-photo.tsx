import { cn } from "@/lib/utils";

interface OrderPhotoInterface {
  url: string | undefined;
  customerName: string;
  className?: string;
  /** Text for screen readers when the photo matters (the order page). Empty means decorative. */
  alt?: string;
}

/** The business's own photo, or the customer's first letter while there's none. */
export default function OrderPhoto({ url, customerName, className, alt = "" }: OrderPhotoInterface) {
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden bg-brand-soft text-brand-text", className)}>
      {url ? (
        <img src={url} alt={alt} className="size-full object-cover" loading="lazy" />
      ) : (
        <span aria-hidden="true" className="font-display text-[1.6em] font-bold uppercase">
          {customerName.trim().charAt(0) || "?"}
        </span>
      )}
    </span>
  );
}
