// Sends Web Push messages with VAPID keys and removes phones that no longer accept them (404/410).
// Adapted from Circle's supabase/functions/_shared/webpush.ts.
import webpush from "npm:web-push@3";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

export interface PushSub {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushMessage {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

let configured = false;

/** Returns what's missing, or null when ready to send. */
export function initWebPush(): string | null {
  if (configured) return null;
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY")?.trim();
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY")?.trim();
  const subject = Deno.env.get("VAPID_SUBJECT")?.trim() || "mailto:notifications@chalk.app";
  if (!publicKey || !privateKey) return "Missing VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY";
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return null;
}

/** Sends one message to each phone given. Says how many worked, and why the others didn't. */
export async function sendPushToSubs(
  db: SupabaseClient,
  subs: PushSub[],
  message: PushMessage,
): Promise<{ sent: number; failed: number; codes: number[]; errors: string[] }> {
  const payload = JSON.stringify(message);
  let sent = 0;
  let failed = 0;
  const codes: number[] = [];
  const errors: string[] = [];

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, {
          TTL: 60 * 60 * 6, // a reminder older than 6 hours is no use
          urgency: "high",
        });
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number })?.statusCode;
        if (status) codes.push(status);
        const e = err as { body?: string; message?: string };
        errors.push([status, e.body || e.message].filter(Boolean).join(" ").slice(0, 200));
        if (status === 404 || status === 410) {
          // The phone dropped this subscription: remove it so it isn't tried again.
          await db.from("push_subscriptions").delete().eq("id", sub.id);
        } else {
          console.error("Push failed for", sub.id, err);
        }
        failed++;
      }
    }),
  );

  return { sent, failed, codes, errors };
}
