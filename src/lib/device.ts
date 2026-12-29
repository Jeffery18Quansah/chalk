/**
 * - installed: opened from the Home Screen, go straight on
 * - needs_install: iPhone browser; notifications only work once the app is on the Home Screen,
 *   and the Home Screen app does not share storage with the browser, so install before setup
 * - in_app_browser: inside Snapchat, TikTok or Instagram, which can't add to the Home Screen
 * - not_needed: Android or a computer, nothing to block
 */
export type InstallState = "installed" | "needs_install" | "in_app_browser" | "not_needed";

interface DeviceInfo {
  userAgent: string;
  maxTouchPoints: number;
  standalone: boolean;
}

const inAppBrowsers = /Snapchat|musical_ly|BytedanceWebview|TikTok|Instagram|FBAN|FBAV/i;

export function getInstallState({ userAgent, maxTouchPoints, standalone }: DeviceInfo): InstallState {
  if (standalone) return "installed";

  // Newer iPads say they are a Mac; a Mac has no touch screen.
  const isIos = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  if (!isIos) return "not_needed";

  return inAppBrowsers.test(userAgent) ? "in_app_browser" : "needs_install";
}

/** Reads the real browser. Kept separate so getInstallState can be tested as a plain function. */
export function readInstallState(): InstallState {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return getInstallState({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: iosStandalone || window.matchMedia("(display-mode: standalone)").matches,
  });
}
