import { CaretRightIcon, CopySimpleIcon, LinkSimpleIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { linkIsOpen } from "../../../supabase/functions/_shared/order-link-rules";
import type { OrderLinkModel } from "@/models/order-link";
import { Button } from "@/components/ui/button";
import { orderLinkUrl } from "@/lib/order-link";
import { formatMoney, longDate } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { paths } from "@/paths";

interface LinkCardInterface {
  link: OrderLinkModel;
  /** The business's date, to tell whether the last day has passed. */
  today: string;
  coverUrl: string | undefined;
  businessName: string | null;
  turning: boolean;
  onTurn: (on: boolean) => void;
}

/** What the link is doing right now, in a few words. */
function statusText(link: OrderLinkModel, today: string): string {
  if (!link.is_on) return "Off";
  if (link.ends_on && link.ends_on < today) return `Ended ${longDate(link.ends_on)}`;
  if (link.ends_on) return `On · ends ${longDate(link.ends_on)}`;
  return "On";
}

/** One link in the list: its photo, name and status, a switch, and Copy and Share while customers can use it. */
export default function LinkCard({ link, today, coverUrl, businessName, turning, onTurn }: LinkCardInterface) {
  // variables
  const url = orderLinkUrl(link.token);
  const open = linkIsOpen(link, today);
  const name = link.is_main ? "Main link" : link.title;

  // functions
  const copy = () => {
    navigator.clipboard
      .writeText(url)
      .then(() => {
        haptic("success");
        toast.success("Link copied");
      })
      .catch(() => toast.error("Couldn't copy. Open the link and copy it from there."));
  };

  const share = () => {
    haptic();
    const title = link.is_main ? (businessName ?? "Order") : link.title;
    navigator.share({ title, text: "Send me your order here:", url }).catch(() => undefined); // closing the share sheet isn't an error
  };

  return (
    <li className="rounded-card bg-surface p-4">
      <div className="flex items-center gap-3">
        <Link to={paths.links.editRoute} params={{ linkId: link.id }} className="flex min-w-0 flex-1 items-center gap-3.5 rounded-input">
          <span className="grid h-[70px] w-14 shrink-0 place-items-center overflow-hidden rounded-[13px] bg-brand-soft text-brand-text">
            {coverUrl ? <img src={coverUrl} alt="" className="size-full object-cover" /> : <LinkSimpleIcon size={26} aria-hidden="true" />}
          </span>
          <span className="min-w-0">
            <b className="block truncate font-semibold">{name}</b>
            {(link.is_main || link.items.length > 0 || Boolean(link.deposit_minor)) && (
              <small className="block text-sm text-ink-soft">
                {[
                  link.is_main && "For any order",
                  link.items.length > 0 && `${link.items.length} ${link.items.length === 1 ? "item" : "items"} with prices`,
                  link.deposit_minor !== null && link.deposit_minor > 0 && `${formatMoney(link.deposit_minor)} to book`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            )}
            <small className={cn("mt-0.5 flex items-center gap-1.5 text-sm font-semibold", open ? "text-brand-text" : "text-ink-soft")}>
              <span aria-hidden="true" className={cn("size-2 rounded-full", open ? "bg-brand-text" : "bg-line")} />
              {statusText(link, today)}
            </small>
          </span>
          <CaretRightIcon size={18} className="ml-auto shrink-0 text-ink-faint" aria-hidden="true" />
        </Link>

        <button
          type="button"
          role="switch"
          aria-checked={link.is_on}
          aria-label={`${name}: ${link.is_on ? "on" : "off"}`}
          disabled={turning}
          onClick={() => {
            haptic();
            onTurn(!link.is_on);
          }}
          className="grid h-11 w-14 shrink-0 place-items-center rounded-full disabled:opacity-60"
        >
          <span aria-hidden="true" className={cn("relative h-7 w-12 rounded-full transition-colors", link.is_on ? "bg-action" : "bg-line")}>
            <span className={cn("absolute top-0.5 left-0 size-6 rounded-full bg-page shadow transition-transform", link.is_on ? "translate-x-[22px]" : "translate-x-0.5")} />
          </span>
        </button>
      </div>

      {open ? (
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <Button variant="secondary" size="sm" className="bg-page" onClick={copy}>
            <CopySimpleIcon size={18} aria-hidden="true" />
            Copy link
          </Button>
          {"share" in navigator ? (
            <Button variant="secondary" size="sm" className="bg-page" onClick={share}>
              <ShareNetworkIcon size={18} aria-hidden="true" />
              Share
            </Button>
          ) : (
            <a href={url} target="_blank" rel="noreferrer" className="grid h-11 place-items-center rounded-full bg-page font-semibold">
              Open
            </a>
          )}
        </div>
      ) : (
        link.is_on && <p className="mt-3 text-sm text-ink-soft">This link has ended. Open it and change the end date to use it again.</p>
      )}
    </li>
  );
}
