import { describe, expect, it } from "vitest";

import { getInstallState } from "./device";

const iphoneSafari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const iphoneChrome =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0 Mobile/15E148 Safari/604.1";
const iphoneSnapchat =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Snapchat/13.40.0.40 (like Safari/8621.2.5.10.8, panda)";
const iphoneTikTok =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_40.2.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/en Region/GH BytedanceWebview/d8a21c6";
const iphoneInstagram =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 380.0.0.0 (iPhone15,2; iOS 18_5; en_GH)";
const ipadAsMac =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const androidChrome =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Mobile Safari/537.36";
const desktopChrome =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Safari/537.36";

describe("getInstallState", () => {
  it("asks to install in iPhone Safari before setup", () => {
    expect(getInstallState({ userAgent: iphoneSafari, maxTouchPoints: 5, standalone: false })).toBe("needs_install");
  });

  it("also asks in other iPhone browsers, which can add to the Home Screen too", () => {
    expect(getInstallState({ userAgent: iphoneChrome, maxTouchPoints: 5, standalone: false })).toBe("needs_install");
  });

  it("treats an iPad that reports itself as a Mac like an iPhone", () => {
    expect(getInstallState({ userAgent: ipadAsMac, maxTouchPoints: 5, standalone: false })).toBe("needs_install");
  });

  it("says to open Safari inside Snapchat, TikTok and Instagram", () => {
    for (const userAgent of [iphoneSnapchat, iphoneTikTok, iphoneInstagram]) {
      expect(getInstallState({ userAgent, maxTouchPoints: 5, standalone: false })).toBe("in_app_browser");
    }
  });

  it("goes straight on once the app is opened from the Home Screen", () => {
    expect(getInstallState({ userAgent: iphoneSafari, maxTouchPoints: 5, standalone: true })).toBe("installed");
  });

  it("does not block Android or desktop", () => {
    expect(getInstallState({ userAgent: androidChrome, maxTouchPoints: 5, standalone: false })).toBe("not_needed");
    expect(getInstallState({ userAgent: desktopChrome, maxTouchPoints: 0, standalone: false })).toBe("not_needed");
  });

  it("does not mistake a real Mac for an iPad", () => {
    expect(getInstallState({ userAgent: ipadAsMac, maxTouchPoints: 0, standalone: false })).toBe("not_needed");
  });
});
