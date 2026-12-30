// Sends one SMS through Africa's Talking with Chalk's account (Supabase secrets, never in the app):
//   AFRICASTALKING_API_KEY   the API key
//   AFRICASTALKING_USERNAME  the app's username ("sandbox" for the test sandbox)
//   AFRICASTALKING_SENDER_ID optional: an approved sender name; without it Africa's Talking uses its default
// Matches what the official africastalking npm package (0.8.4, lib/sms.js) sends: a form POST to
// /version1/messaging with an apikey header, answered with 201 and SMSMessageData.

export interface SmsResult {
  sent: boolean;
  /** Why it wasn't sent, for the logs. */
  detail?: string;
}

interface Recipient {
  status?: string;
  statusCode?: number;
}

export function smsConfigured(): boolean {
  return Boolean(Deno.env.get("AFRICASTALKING_API_KEY") && Deno.env.get("AFRICASTALKING_USERNAME"));
}

export async function sendSms(to: string, message: string): Promise<SmsResult> {
  const apiKey = Deno.env.get("AFRICASTALKING_API_KEY");
  const username = Deno.env.get("AFRICASTALKING_USERNAME");
  if (!apiKey || !username) return { sent: false, detail: "AFRICASTALKING_API_KEY or AFRICASTALKING_USERNAME is not set" };

  const base = username === "sandbox" ? "https://api.sandbox.africastalking.com" : "https://api.africastalking.com";
  const body = new URLSearchParams({ username, to, message, bulkSMSMode: "1" });
  const senderId = Deno.env.get("AFRICASTALKING_SENDER_ID")?.trim();
  if (senderId) body.set("from", senderId);

  try {
    const response = await fetch(`${base}/version1/messaging`, {
      method: "POST",
      headers: { apikey: apiKey, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json().catch(() => null);
    const recipient: Recipient | undefined = result?.SMSMessageData?.Recipients?.[0];
    // 100–102 mean processed, sent or queued. Anything else (no balance, bad number, blocked…) is a failure.
    const accepted = recipient?.status === "Success" || [100, 101, 102].includes(recipient?.statusCode ?? 0);
    if (response.status === 201 && accepted) return { sent: true };
    return { sent: false, detail: `${response.status} ${result?.SMSMessageData?.Message ?? ""} ${recipient?.status ?? ""}`.trim() };
  } catch (error) {
    return { sent: false, detail: String(error) };
  }
}
