export type PayoutKind = "momo" | "bank";

/** One row of payout_accounts: where the business's online deposits are paid out to. Only the server writes it. */
export interface PayoutAccountModel {
  owner_id: string;
  kind: PayoutKind;
  bank_code: string;
  bank_name: string;
  account_last4: string;
  account_name: string;
}

/** A mobile money network or bank Paystack can pay out to. */
export interface PayoutBankModel {
  code: string;
  name: string;
  kind: PayoutKind;
}

export interface PayoutAccountInput {
  kind: PayoutKind;
  bankCode: string;
  accountNumber: string;
}

/** What Paystack found for the typed number. Some mobile money networks don't share the name. */
export interface PayoutCheckModel {
  accountName: string | null;
  bankName: string;
}
