import { CheckCircleIcon, WalletIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { useCheckPayoutAccount, usePayoutAccount, usePayoutBanks, useRemovePayoutAccount, useSavePayoutAccount } from "@/hooks";
import type { PayoutAccountInput, PayoutCheckModel, PayoutKind } from "@/models/payout-account";
import TextField from "@/components/order-form/text-field";
import ChoiceButton from "@/components/choice-button";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";

interface PayoutAccountInterface {
  /** At least one link has a pay to book amount, so customers are asked to pay once an account is saved. */
  hasDeposit: boolean;
}

/** Where online deposits from the order link are paid: the business's own mobile money wallet or bank account. */
export default function PayoutAccount({ hasDeposit }: PayoutAccountInterface) {
  // state
  const [editing, setEditing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  // hooks
  const account = usePayoutAccount();
  const removeAccount = useRemovePayoutAccount();

  // functions
  const remove = () => {
    haptic();
    removeAccount.mutate(undefined, {
      onSuccess: () => {
        setConfirmRemove(false);
        toast("Online payments are off", { description: "Customers will send orders without paying first." });
      },
      onError: (error) => toast.error("Couldn't turn it off", { description: error.message }),
    });
  };

  if (account.isPending) {
    return <div aria-label="Loading payout account" className="mt-6 h-28 animate-pulse rounded-card bg-surface" />;
  }

  if (account.isError) {
    return (
      <div role="alert" className="mt-6 rounded-card bg-surface p-5">
        <p className="font-semibold">Couldn't load your payout account</p>
        <p className="mt-1.5 text-sm text-ink-soft">{account.error.message}</p>
        <Button variant="secondary" size="sm" className="mt-4 bg-page" onClick={() => void account.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (editing) {
    return <PayoutForm onDone={() => setEditing(false)} />;
  }

  const saved = account.data;

  if (!saved) {
    return (
      <div className="mt-6 rounded-card bg-surface p-5">
        <p className="font-semibold">Take payments online</p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
          Customers pay the amount to book by mobile money or card when they send the order. It goes straight to your account, and paid orders are added
          for you.
        </p>
        <Button className="mt-5 w-full" onClick={() => setEditing(true)}>
          <WalletIcon size={20} weight="bold" aria-hidden="true" />
          Add payout account
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-card bg-surface p-5">
      <p className="text-sm font-semibold text-ink-soft">Payments go to</p>
      <p className="mt-1.5 font-semibold">{saved.account_name}</p>
      <p className="text-sm text-ink-soft">
        {saved.bank_name} · ending {saved.account_last4}
      </p>
      {!hasDeposit && <p className="mt-3 text-sm font-semibold text-late">None of your links has a Pay to book amount, so customers won't be asked to pay. Set one on a link.</p>}

      {confirmRemove ? (
        <div role="alert" className="mt-4 rounded-input bg-late-soft p-4 text-late">
          <p className="text-sm font-semibold">Stop taking payments online? Customers will send orders without paying, and you'll accept each one.</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <Button size="sm" className="bg-late text-page active:bg-late" onClick={remove} disabled={removeAccount.isPending}>
              Stop
            </Button>
            <Button size="sm" variant="secondary" className="bg-page" onClick={() => setConfirmRemove(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Button variant="secondary" size="sm" className="bg-page" onClick={() => setEditing(true)}>
            Change
          </Button>
          <Button variant="ghost" size="sm" className="text-ink-soft" onClick={() => setConfirmRemove(true)}>
            Stop online payments
          </Button>
        </div>
      )}
    </div>
  );
}

interface PayoutFormInterface {
  onDone: () => void;
}

/** Pick mobile money or bank, the network, type the number, see the name Paystack finds, then save. */
function PayoutForm({ onDone }: PayoutFormInterface) {
  // state
  const [kind, setKind] = useState<PayoutKind>("momo");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [found, setFound] = useState<PayoutCheckModel | null>(null);

  // hooks
  const banks = usePayoutBanks(true);
  const checkAccount = useCheckPayoutAccount();
  const saveAccount = useSavePayoutAccount();

  // variables
  const choices = (banks.data ?? []).filter((bank) => bank.kind === kind);
  const input: PayoutAccountInput = { kind, bankCode, accountNumber };
  const problem = checkAccount.error?.message ?? saveAccount.error?.message ?? null;

  // functions
  const changeKind = (next: PayoutKind) => {
    setKind(next);
    setBankCode("");
    setFound(null);
    checkAccount.reset();
  };

  const check = () => {
    if (!bankCode) return void toast.error(kind === "momo" ? "Pick your network first." : "Pick your bank first.");
    haptic();
    saveAccount.reset();
    checkAccount.mutate(input, {
      onSuccess: (result) => setFound(result),
      onError: () => haptic("warning"),
    });
  };

  const save = () => {
    haptic();
    saveAccount.mutate(input, {
      onSuccess: () => {
        haptic("success");
        toast.success("Payout account saved", { description: "Customers can now pay online to book." });
        onDone();
      },
      onError: () => haptic("warning"),
    });
  };

  return (
    <div className="mt-6 rounded-card bg-surface p-5">
      <p className="font-semibold">Where should payments go?</p>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <ChoiceButton selected={kind === "momo"} className="rounded-input bg-page" onClick={() => changeKind("momo")}>
          Mobile money
        </ChoiceButton>
        <ChoiceButton selected={kind === "bank"} className="rounded-input bg-page" onClick={() => changeKind("bank")}>
          Bank
        </ChoiceButton>
      </div>

      {banks.isPending ? (
        <div aria-label="Loading networks" className="mt-6 h-[52px] animate-pulse rounded-input bg-page" />
      ) : banks.isError ? (
        <div role="alert" className="mt-6 text-sm">
          <p className="font-semibold text-late">{banks.error.message}</p>
          <Button variant="secondary" size="sm" className="mt-3 bg-page" onClick={() => void banks.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div>
          <label htmlFor="payout-bank" className="mt-6 mb-2.5 block text-[15px] font-semibold">
            {kind === "momo" ? "Network" : "Bank"}
          </label>
          <select
            id="payout-bank"
            value={bankCode}
            onChange={(event) => {
              setBankCode(event.target.value);
              setFound(null);
            }}
            className="h-[52px] w-full rounded-input bg-page px-4 text-[17px]"
          >
            <option value="">Choose…</option>
            {choices.map((bank) => (
              <option key={bank.code} value={bank.code}>
                {bank.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <TextField
        id="payout-number"
        label={kind === "momo" ? "Mobile money number" : "Account number"}
        inputMode="numeric"
        autoComplete="off"
        placeholder={kind === "momo" ? "024 123 4567" : ""}
        value={accountNumber}
        onChange={(value) => {
          setAccountNumber(value);
          setFound(null);
        }}
        className="[&_input]:bg-page"
      />

      {problem && (
        <p role="alert" className="mt-4 text-sm font-semibold text-late">
          {problem}
        </p>
      )}

      {found ? (
        <div className="mt-5 rounded-input bg-page p-4">
          {found.accountName ? (
            <p className="flex items-start gap-2 font-semibold">
              <CheckCircleIcon size={20} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-brand-text" />
              {found.accountName}
            </p>
          ) : (
            <p className="text-sm font-semibold">{found.bankName} didn't share the name for this number. Make sure the number is right.</p>
          )}
          <p className="mt-1 text-sm text-ink-soft">Is this your account? Customer payments will go here.</p>
          <Button className="mt-4 w-full" onClick={save} disabled={saveAccount.isPending}>
            {saveAccount.isPending ? "Saving…" : "Yes, save it"}
          </Button>
        </div>
      ) : (
        <Button className="mt-5 w-full" onClick={check} disabled={checkAccount.isPending || !accountNumber.trim() || banks.isPending}>
          {checkAccount.isPending ? "Checking…" : "Check account"}
        </Button>
      )}

      <Button variant="ghost" size="sm" className="mt-2 w-full text-ink-soft" onClick={onDone}>
        Cancel
      </Button>
    </div>
  );
}
