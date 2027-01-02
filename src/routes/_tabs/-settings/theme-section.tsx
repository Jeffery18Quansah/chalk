import { CaretDownIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { findTrade, type TradeId } from "@/lib/trades";
import ChoiceButton from "@/components/choice-button";
import { themes, type ThemeId } from "@/lib/theme";

interface ThemeSectionInterface {
  tradeId: TradeId;
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
}

/**
 * Pick the app's colours. Also used on the order link, so customers see the same colours.
 * The three that suit what the business makes come first; every other colour is one tap away.
 */
export default function ThemeSection({ tradeId, value, onChange }: ThemeSectionInterface) {
  // state
  const [opened, setOpened] = useState(false);

  // variables
  const suggestedIds: ThemeId[] = findTrade(tradeId).themes;
  const suggested = themes.filter((theme) => suggestedIds.includes(theme.id)).sort((a, b) => suggestedIds.indexOf(a.id) - suggestedIds.indexOf(b.id));
  const others = themes.filter((theme) => !suggestedIds.includes(theme.id));
  // The picked colour is never hidden, also right after switching what you make.
  const pickedIsOther = !suggestedIds.includes(value);
  const showOthers = opened || pickedIsOther;

  return (
    <section>
      <h2 className="type-section mt-10">Colour</h2>
      <p className="mt-1.5 text-sm text-ink-soft">For the app and your order link. These three suit what you make.</p>
      <div role="group" aria-label="Colours that suit what you make" className="mt-4 grid grid-cols-3 gap-2.5">
        {suggested.map((theme) => (
          <ThemeChoice key={theme.id} theme={theme} selected={value === theme.id} onSelect={onChange} />
        ))}
      </div>

      <button
        type="button"
        aria-expanded={showOthers}
        aria-controls="more-colours"
        disabled={pickedIsOther}
        onClick={() => setOpened((open) => !open)}
        className="mt-3 flex min-h-11 items-center gap-1.5 font-semibold text-brand-text"
      >
        More colours
        <CaretDownIcon size={16} weight="bold" aria-hidden="true" className={showOthers ? "rotate-180" : undefined} />
      </button>
      {showOthers && (
        <div id="more-colours" role="group" aria-label="More colours" className="mt-2 grid grid-cols-3 gap-2.5">
          {others.map((theme) => (
            <ThemeChoice key={theme.id} theme={theme} selected={value === theme.id} onSelect={onChange} />
          ))}
        </div>
      )}
    </section>
  );
}

interface ThemeChoiceInterface {
  theme: (typeof themes)[number];
  selected: boolean;
  onSelect: (theme: ThemeId) => void;
}

function ThemeChoice({ theme, selected, onSelect }: ThemeChoiceInterface) {
  return (
    <ChoiceButton selected={selected} onClick={() => onSelect(theme.id)} className="grid gap-2 rounded-card p-2 pb-3 text-left">
      {/* A tiny board in the theme's colour with the chalk tick from the logo. */}
      <span aria-hidden="true" className="relative block h-14 overflow-hidden rounded-[14px]" style={{ backgroundColor: theme.brand }}>
        <svg viewBox="0 0 96 56" className="absolute inset-0 h-full w-full">
          <path d="M30 29l9 9 16-20" fill="none" stroke={theme.chalk} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="62" y="40" width="18" height="5" rx="2.5" fill="#ffffff" opacity=".85" transform="rotate(-8 71 42)" />
        </svg>
      </span>
      <span className="px-1">
        <span className="block text-[15px] leading-tight">{theme.name}</span>
        <span className="block text-xs leading-snug font-medium text-ink-soft [[aria-pressed=true]_&]:text-inherit">{theme.mood}</span>
      </span>
    </ChoiceButton>
  );
}
