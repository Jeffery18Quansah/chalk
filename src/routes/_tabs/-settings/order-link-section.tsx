import { CopySimpleIcon, LinkSimpleIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { makeLinkToken, orderLinkUrl } from "@/lib/order-link";
import TextField from "@/components/order-form/text-field";
import type { ProfileModel } from "@/models/profile";
import { Button } from "@/components/ui/button";
import { useUpdateProfile } from "@/hooks";
import { haptic } from "@/lib/haptics";

import PayoutAccount from "./payout-account";

interface OrderLinkSectionInterface {
  profile: ProfileModel;
  /** Other settings have unsaved changes. Turning the link on or off saves at once, which would drop them. */
  dirty: boolean;
  deposit: string;
  rushFee: string;
  onDepositChange: (value: string) => void;
  onRushFeeChange: (value: string) => void;
  errors: Record<string, string>;
}

/** Turn the customer order link on or off, share it, and set the deposit and rush fee it shows. */
export default function OrderLinkSection({ profile, dirty, deposit, rushFee, onDepositChange, onRushFeeChange, errors }: OrderLinkSectionInterface) {
  // state
  const [confirmOff, setConfirmOff] = useState(false);

  // hooks
  const updateProfile = useUpdateProfile();

  // variables
  const token = profile.order_link_token;
  const url = token ? orderLinkUrl(token) : null;

  // functions
  const turnOn = () => {
    haptic();
    updateProfile.mutate(
      { order_link_token: makeLinkToken() },
      {
        onSuccess: () => {
          haptic("success");
          toast.success("Order link is on", { description: "Share it in your story or status." });
        },
        onError: (error) => {
          haptic("warning");
          toast.error("Couldn't turn it on", { description: error.message });
        },
      },
    );
  };

  const turnOff = () => {
    haptic();
    updateProfile.mutate(
      { order_link_token: null },
      {
        onSuccess: () => {
          setConfirmOff(false);
          toast("Order link is off", { description: "The old link no longer works." });
        },
        onError: (error) => toast.error("Couldn't turn it off", { description: error.message }),
      },
    );
  };

  const copy = (link: string) => {
    navigator.clipboard
      .writeText(link)
      .then(() => {
        haptic("success");
        toast.success("Link copied");
      })
      .catch(() => toast.error("Couldn't copy. Press and hold the link to copy it."));
  };

  const share = (link: string) => {
    haptic();
    navigator
      .share({ title: profile.business_name ?? "Order", text: "Send me your order here:", url: link })
      .catch(() => undefined); // closing the share sheet isn't an error
  };

  return (
    <section>
      <h2 className="type-section mt-10">Order link</h2>

      {!url ? (
        <div className="mt-4 rounded-card bg-surface p-5">
          <p className="font-semibold">Let customers send their own orders</p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            Share one link in your story or status. Customers fill in their details, and you accept each order before it's added.
          </p>
          <Button className="mt-5 w-full" onClick={turnOn} disabled={updateProfile.isPending || dirty}>
            <LinkSimpleIcon size={20} weight="bold" aria-hidden="true" />
            {updateProfile.isPending ? "Turning on…" : "Turn on order link"}
          </Button>
          {dirty && <p className="mt-2.5 text-center text-sm text-ink-soft">Save your changes first.</p>}
        </div>
      ) : (
        <>
          <div className="mt-4 rounded-card bg-surface p-5">
            <p className="flex items-center gap-2 font-semibold">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-brand-text" />
              On: customers can send orders
            </p>
            <p className="mt-3 rounded-input bg-page px-4 py-3 text-sm break-all select-all">{url}</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Button variant="secondary" size="sm" className="bg-page" onClick={() => copy(url)}>
                <CopySimpleIcon size={18} aria-hidden="true" />
                Copy
              </Button>
              {"share" in navigator ? (
                <Button variant="secondary" size="sm" className="bg-page" onClick={() => share(url)}>
                  <ShareNetworkIcon size={18} aria-hidden="true" />
                  Share
                </Button>
              ) : (
                <a href={url} target="_blank" rel="noreferrer" className="grid h-11 place-items-center rounded-full bg-page font-semibold">
                  Open
                </a>
              )}
            </div>
            {confirmOff ? (
              <div role="alert" className="mt-4 rounded-input bg-late-soft p-4 text-late">
                <p className="text-sm font-semibold">Turn it off? The link stops working straight away. Turning it on again makes a new link.</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <Button size="sm" className="bg-late text-page active:bg-late" onClick={turnOff} disabled={updateProfile.isPending || dirty}>
                    Turn off
                  </Button>
                  <Button size="sm" variant="secondary" className="bg-page" onClick={() => setConfirmOff(false)}>
                    Keep it on
                  </Button>
                </div>
                {dirty && <p className="mt-2.5 text-sm">Save your changes first.</p>}
              </div>
            ) : (
              <Button variant="ghost" size="sm" className="mt-2 w-full text-ink-soft" onClick={() => setConfirmOff(true)}>
                Turn off order link
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <TextField
              id="deposit"
              label="Pay to book (GH₵)"
              inputMode="decimal"
              placeholder="None"
              value={deposit}
              onChange={onDepositChange}
              error={errors.deposit}
            />
            <TextField
              id="rush-fee"
              label="Rush fee (GH₵)"
              inputMode="decimal"
              placeholder="None"
              value={rushFee}
              onChange={onRushFeeChange}
              error={errors.rushFee}
            />
          </div>
          <p className="mt-2 text-sm text-ink-soft">Customers see these on the link. Leave empty to not show them.</p>

          <PayoutAccount hasDeposit={Boolean(profile.deposit_minor)} />
        </>
      )}
    </section>
  );
}
