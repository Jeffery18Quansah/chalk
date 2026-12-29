import type { PayoutAccountInput, PayoutAccountModel, PayoutBankModel, PayoutCheckModel } from "@/models/payout-account";
import { requireSupabase } from "@/lib/supabase";

const errorText: Record<string, string> = {
  bad_number: "Enter the 10-digit mobile money number, like 024 123 4567.",
  bad_account: "Check the account number and try again.",
  name_not_found: "Paystack couldn't find that account. Check the number and the bank.",
  account_not_accepted: "Paystack didn't accept that account. Check the details and try again.",
  paystack_unavailable: "Paystack isn't answering right now. Try again in a minute.",
  sign_in_first: "Sign in again, then try once more.",
};

/** Calls the paystack-payout function and turns its error codes into sentences. */
async function callPayout<T>(body: Record<string, unknown>): Promise<T> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.functions.invoke<T>("paystack-payout", { body });
  if (!error && data) return data;

  const response = error?.context as Response | undefined;
  if (response?.status === 404) throw new Error("Online deposits aren't set up on the server yet. Deploy the paystack-payout function.");
  const code = await response
    ?.json()
    .then((json: { error?: string }) => json.error)
    .catch(() => undefined);
  throw new Error((code && errorText[code]) || "Couldn't reach Chalk. Check your connection and try again.");
}

/** The payout account, or null when the business hasn't set one up. */
export async function getPayoutAccountService(): Promise<PayoutAccountModel | null> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("payout_accounts")
    .select("owner_id, kind, bank_code, bank_name, account_last4, account_name")
    .maybeSingle<PayoutAccountModel>();
  if (error) throw error;

  return data;
}

export const getPayoutBanksService = () => callPayout<{ banks: PayoutBankModel[] }>({ action: "banks" }).then((res) => res.banks);

export const checkPayoutAccountService = (input: PayoutAccountInput) => callPayout<PayoutCheckModel>({ action: "check", ...input });

export const savePayoutAccountService = (input: PayoutAccountInput) => callPayout<{ accountName: string }>({ action: "save", ...input });

export const removePayoutAccountService = () => callPayout<{ ok: true }>({ action: "remove" });
