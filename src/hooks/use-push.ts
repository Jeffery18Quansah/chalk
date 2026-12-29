import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { forgetPushService, registerPushService, sendTestPushService } from "@/services/push";
import { currentSubscription, pushConfigured, pushSupported, subscribeThisPhone } from "@/lib/push";
import { readInstallState } from "@/lib/device";

/**
 * - unsupported: this browser can't do notifications
 * - needs_install: iPhone, not on the Home Screen yet (iPhone only allows notifications there)
 * - not_configured: this build has no VAPID key
 * - blocked: the person said no; only the phone's Settings can undo that
 * - off / on
 */
export type PushStatus = "unsupported" | "needs_install" | "not_configured" | "blocked" | "off" | "on";

async function readPushStatus(): Promise<PushStatus> {
  if (readInstallState() === "needs_install" || readInstallState() === "in_app_browser") return "needs_install";
  if (!pushSupported()) return "unsupported";
  if (!pushConfigured) return "not_configured";
  if (Notification.permission === "denied") return "blocked";

  const subscription = await currentSubscription();
  return subscription && Notification.permission === "granted" ? "on" : "off";
}

const pushKey = ["push-status"];

export const usePushStatus = () => useQuery({ queryKey: pushKey, queryFn: readPushStatus, networkMode: "always" });

/** Asks permission (must follow a tap on iPhone), subscribes this phone and saves it on the server. */
export const useTurnOnPush = () => {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: "always",
    mutationFn: async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return permission;

      const { subscription, replaced } = await subscribeThisPhone();
      if (replaced) await forgetPushService(replaced).catch(() => undefined);
      await registerPushService(subscription);
      return permission;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: pushKey }),
  });
};

export const useTurnOffPush = () => {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: "always",
    mutationFn: async () => {
      const subscription = await currentSubscription();
      if (!subscription) return;
      // Stop it on the phone first: even if the server delete fails offline, the address is dead
      // and the server removes it the next time a message bounces.
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();
      await forgetPushService(endpoint).catch(() => undefined);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: pushKey }),
  });
};

export const useSendTestPush = () =>
  useMutation({
    mutationFn: async () => {
      const subscription = await currentSubscription();
      if (!subscription) return { result: "not_registered" as const };
      return sendTestPushService(subscription.endpoint);
    },
  });

/** At startup: keeps this phone linked to whoever is signed in, and swaps out old-key subscriptions. */
export async function relinkPushSubscription(): Promise<void> {
  if (!pushConfigured || !pushSupported() || Notification.permission !== "granted") return;
  if (!(await currentSubscription())) return;

  const { subscription, replaced } = await subscribeThisPhone();
  if (replaced) await forgetPushService(replaced).catch(() => undefined);
  await registerPushService(subscription);
}
