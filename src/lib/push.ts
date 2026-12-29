// The browser half of notifications: support checks and this phone's push subscription.
// Adapted from Circle's src/lib/push.ts.

const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() ?? "";

/** Built with the public VAPID key, so the app can ask for notifications. */
export const pushConfigured = vapidPublicKey !== "";

export function pushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function keyToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export function encodeKey(key: ArrayBuffer | null): string {
  if (!key) return "";
  let binary = "";
  for (const byte of new Uint8Array(key)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
}

/**
 * False when the subscription was made with other keys than this version uses. Push services
 * then refuse every message (Apple says VapidPkHashMismatch), so it must be replaced.
 */
function madeWithCurrentKey(subscription: PushSubscription): boolean {
  const used = subscription.options?.applicationServerKey;
  if (!used) return true;
  return encodeKey(used) === encodeKey(keyToBytes(vapidPublicKey).buffer);
}

/** This phone's subscription, made now if needed, and replaced if it was made with old keys. */
export async function subscribeThisPhone(): Promise<{ subscription: PushSubscription; replaced: string | null }> {
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  let replaced: string | null = null;

  if (subscription && !madeWithCurrentKey(subscription)) {
    replaced = subscription.endpoint;
    await subscription.unsubscribe().catch(() => undefined);
    subscription = null;
  }

  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyToBytes(vapidPublicKey),
  });

  return { subscription, replaced };
}
