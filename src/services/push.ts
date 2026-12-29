import { encodeKey } from "@/lib/push";
import { requireSupabase } from "@/lib/supabase";

/** Links this phone to the signed-in account (and unlinks it from any other one). */
export async function registerPushService(subscription: PushSubscription): Promise<void> {
  const supabase = requireSupabase();
  const p256dh = encodeKey(subscription.getKey("p256dh"));
  const auth = encodeKey(subscription.getKey("auth"));
  if (!p256dh || !auth) throw new Error("This browser gave an incomplete notification address.");

  const { error } = await supabase.rpc("register_push_subscription", {
    p_endpoint: subscription.endpoint,
    p_p256dh: p256dh,
    p_auth: auth,
  });
  if (error) throw new Error("Couldn't save notifications on the server. Check your connection.");
}

export async function forgetPushService(endpoint: string): Promise<void> {
  const supabase = requireSupabase();

  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) throw error;
}

export type PushTestResult = "sent" | "not_registered" | "expired" | "keys_mismatch" | "keys_missing" | "failed";

/** Asks the server to send a notification to this phone now. */
export async function sendTestPushService(endpoint: string): Promise<{ result: PushTestResult; detail?: string }> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.functions.invoke<{ result: PushTestResult; detail?: string }>("push-test", {
    body: { endpoint },
  });
  if (data?.result) return data;

  const status = (error?.context as Response | undefined)?.status;
  if (status === 404) throw new Error("The test isn't set up on the server yet. Deploy the push-test function, then try again.");
  throw new Error("Couldn't reach Chalk. Check your connection and try again.");
}
