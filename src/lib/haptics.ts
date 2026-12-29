// Small taps the phone can feel, so actions are confirmed without looking.
//
// Android: the Vibration API.
// iPhone: Safari has no Vibration API, but since iOS 18 toggling a native switch
// (<input type="checkbox" switch>) gives the system's own light tick. A hidden one is toggled here.
// It only works straight after a tap, which is when these are called. Elsewhere it does nothing.

type Feel = "tap" | "success" | "warning";

const patterns: Record<Feel, number | number[]> = {
  tap: 8,
  success: [12, 40, 18],
  warning: [24, 60, 24],
};

let iosSwitch: HTMLLabelElement | null = null;

function iosTick() {
  if (!iosSwitch) {
    iosSwitch = document.createElement("label");
    iosSwitch.setAttribute("aria-hidden", "true");
    iosSwitch.style.cssText = "position:fixed;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;left:-99px";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.tabIndex = -1;
    iosSwitch.append(input);
    document.body.append(iosSwitch);
  }
  iosSwitch.click();
}

export function haptic(feel: Feel = "tap") {
  if (typeof window === "undefined") return;

  if ("vibrate" in navigator && typeof navigator.vibrate === "function") {
    navigator.vibrate(patterns[feel]);
    return;
  }

  iosTick();
  // A second tick reads as "done" or "look", not just "tapped".
  if (feel !== "tap") window.setTimeout(iosTick, feel === "success" ? 90 : 140);
}
