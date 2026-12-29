// The business's payout account for deposits: a Paystack subaccount on Chalk's Paystack account, so each
// deposit goes straight to their own mobile money wallet or bank account. Signed-in businesses only.
//   { action: "banks" }                                → { banks: [{ code, name, kind }] }
//   { action: "check", kind, bankCode, accountNumber } → { accountName | null, bankName }   (nothing saved)
//   { action: "save",  kind, bankCode, accountNumber } → { accountName, bankName, last4 }
//   { action: "remove" }                               → { ok: true }   (deposits go back to being arranged by hand)
// Adapted from Circle's collect-setup.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

import { preflight, reply } from "../_shared/http.ts";
import { paystack } from "../_shared/paystack.ts";

type Kind = "momo" | "bank";
interface Bank {
  code: string;
  name: string;
  kind: Kind;
}

async function banks(): Promise<Bank[] | null> {
  const [momo, bank] = await Promise.all([
    paystack<{ code: string; name: string; active?: boolean }[]>("/bank?currency=GHS&type=mobile_money&perPage=100"),
    paystack<{ code: string; name: string; active?: boolean }[]>("/bank?currency=GHS&type=ghipss&perPage=100"),
  ]);
  if (!momo.ok || !bank.ok) {
    console.error("Paystack would not list banks", momo.status, momo.message, bank.status, bank.message);
    return null;
  }
  const list = (rows: { code: string; name: string; active?: boolean }[] = [], kind: Kind) =>
    rows.filter((row) => row.active !== false).map((row) => ({ code: row.code, name: row.name, kind }));
  return [...list(momo.data, "momo"), ...list(bank.data, "bank")];
}

/** Checks what was typed and returns the account in the form Paystack takes, or an error code. */
async function readAccount(body: Record<string, unknown>): Promise<{ bank: Bank; accountNumber: string } | { error: string; status: number }> {
  const kind = body.kind as Kind;
  const bankCode = String(body.bankCode ?? "");
  const typed = String(body.accountNumber ?? "").replace(/[\s-]/g, "");
  if ((kind !== "momo" && kind !== "bank") || !bankCode || bankCode.length > 30) return { error: "bad_account", status: 400 };

  const list = await banks();
  if (!list) return { error: "paystack_unavailable", status: 502 };
  const bank = list.find((b) => b.code === bankCode && b.kind === kind);
  if (!bank) return { error: "bad_account", status: 400 };

  if (kind === "momo") {
    // Paystack takes Ghana wallets in the local form, 0XXXXXXXXX.
    const local = typed.replace(/^\+?233/, "0");
    if (!/^0\d{9}$/.test(local)) return { error: "bad_number", status: 400 };
    return { bank, accountNumber: local };
  }
  if (!/^\d{6,20}$/.test(typed)) return { error: "bad_account", status: 400 };
  return { bank, accountNumber: typed };
}

async function resolveName(accountNumber: string, bankCode: string): Promise<string | null> {
  const resolved = await paystack<{ account_name?: string }>(
    `/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
  );
  return resolved.data?.account_name?.trim() || null;
}

async function businessName(db: SupabaseClient, ownerId: string): Promise<string> {
  const { data } = await db.from("profiles").select("business_name, item_word").eq("owner_id", ownerId).maybeSingle();
  return String(data?.business_name || "Chalk business").slice(0, 100);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return reply(401, { error: "sign_in_first" });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  if (body.action === "banks") {
    const list = await banks();
    return list ? reply(200, { banks: list }) : reply(502, { error: "paystack_unavailable" });
  }

  if (body.action === "remove") {
    const { error } = await db.from("payout_accounts").delete().eq("owner_id", user.id);
    return error ? reply(500, { error: "try_again" }) : reply(200, { ok: true });
  }

  if (body.action !== "check" && body.action !== "save") return reply(400, { error: "unknown_action" });

  const account = await readAccount(body);
  if ("error" in account) return reply(account.status, { error: account.error });
  const { bank, accountNumber } = account;
  const resolvedName = await resolveName(accountNumber, bank.code);

  if (body.action === "check") {
    // Banks always have a registered name; some mobile money networks don't share one.
    if (!resolvedName && bank.kind === "bank") return reply(400, { error: "name_not_found" });
    return reply(200, { accountName: resolvedName, bankName: bank.name });
  }

  // Save: reuse the business's subaccount if they have one, so Paystack keeps one record per business.
  const { data: existing } = await db.from("payout_accounts").select("subaccount_code").eq("owner_id", user.id).maybeSingle();
  const details = { business_name: await businessName(db, user.id), settlement_bank: bank.code, account_number: accountNumber };
  const saved = existing
    ? await paystack<{ subaccount_code?: string; account_name?: string }>(`/subaccount/${encodeURIComponent(existing.subaccount_code)}`, {
        method: "PUT",
        body: details,
      })
    : await paystack<{ subaccount_code?: string; account_name?: string }>("/subaccount", {
        // percentage_charge 0: Chalk's own account keeps nothing of each deposit.
        body: { ...details, percentage_charge: 0, description: `Chalk deposits for ${user.id}` },
      });
  if (!saved.ok) {
    console.error("Paystack refused the payout account", saved.status, saved.message);
    return reply(400, { error: "account_not_accepted", detail: saved.message });
  }

  const subaccountCode = saved.data?.subaccount_code || existing?.subaccount_code;
  if (!subaccountCode) return reply(502, { error: "paystack_unavailable" });
  const found = resolvedName || saved.data?.account_name?.trim() || "";
  if (!found && bank.kind === "bank") return reply(400, { error: "name_not_found" });
  // Paystack doesn't name every wallet; the number stands in.
  const accountName = found || `${accountNumber.slice(0, 3)} ${accountNumber.slice(3, 6)} ${accountNumber.slice(6)}`;

  const { error } = await db.from("payout_accounts").upsert({
    owner_id: user.id,
    subaccount_code: subaccountCode,
    kind: bank.kind,
    bank_code: bank.code,
    bank_name: bank.name,
    account_last4: accountNumber.slice(-4),
    account_name: accountName,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error(error);
    return reply(500, { error: "try_again" });
  }
  return reply(200, { accountName, bankName: bank.name, last4: accountNumber.slice(-4) });
});
