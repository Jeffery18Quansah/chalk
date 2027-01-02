// Colour themes. The colours themselves live in src/index.css under html[data-theme="…"].
// The names must match the check in supabase/migrations/0017_trade_themes.sql.

export const themes = [
  { id: "plum", name: "Plum", mood: "with pink", brand: "#5b2150", chalk: "#ffb3c6" },
  { id: "lagoon", name: "Lagoon", mood: "with coral", brand: "#0c5361", chalk: "#ffa48f" },
  { id: "indigo", name: "Indigo", mood: "with mint", brand: "#33389a", chalk: "#9ff0cf" },
  { id: "jade", name: "Jade", mood: "with lilac", brand: "#0b5e45", chalk: "#d4c2ff" },
  { id: "rust", name: "Rust", mood: "with sky blue", brand: "#9a3a13", chalk: "#a6d7ff" },
  { id: "berry", name: "Berry", mood: "with cream", brand: "#8a1c4a", chalk: "#ffe1c2" },
  { id: "cocoa", name: "Cocoa", mood: "with pink", brand: "#5c2e1f", chalk: "#ffb8cc" },
  { id: "pistachio", name: "Pistachio", mood: "with peach", brand: "#1c5f50", chalk: "#ffc9a8" },
  { id: "pepper", name: "Pepper", mood: "with lime", brand: "#9e1b1b", chalk: "#d4f07a" },
  { id: "leaf", name: "Leaf", mood: "with tomato", brand: "#2f5d1e", chalk: "#ffa27a" },
  { id: "charcoal", name: "Charcoal", mood: "with orange", brand: "#2f3036", chalk: "#ffb067" },
  { id: "walnut", name: "Walnut", mood: "with sage", brand: "#4d3522", chalk: "#c9e4b0" },
] as const;

export type ThemeId = (typeof themes)[number]["id"];

/** Remembered on the phone so the app opens in the right colours before the profile loads (see index.html). */
const storageKey = "chalk-theme";

function findTheme(id: string | null | undefined) {
  return themes.find((theme) => theme.id === id) ?? themes[0];
}

/**
 * Colours the page with a theme. `remember` keeps it for the next launch; the customer order page
 * passes false so a maker opening their own link doesn't change their app's colours.
 */
export function applyTheme(id: string | null | undefined, { remember = true } = {}) {
  const theme = findTheme(id);
  if (theme.id === "plum") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme.id;

  // The phone's status bar and app switcher use this colour.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.brand);

  if (remember) localStorage.setItem(storageKey, theme.id);
}
