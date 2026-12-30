import ChoiceButton from "@/components/choice-button";
import { themes, type ThemeId } from "@/lib/theme";

interface ThemeSectionInterface {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
}

/** Pick the app's colours. Also used on the order link, so customers see the same colours. */
export default function ThemeSection({ value, onChange }: ThemeSectionInterface) {
  return (
    <section>
      <h2 className="type-section mt-10">Colour</h2>
      <p className="mt-1.5 text-sm text-ink-soft">For the app and your order link.</p>
      <div role="group" aria-label="Colour" className="mt-4 grid grid-cols-3 gap-2.5">
        {themes.map((theme) => (
          <ChoiceButton
            key={theme.id}
            selected={value === theme.id}
            onClick={() => onChange(theme.id)}
            className="grid gap-2 rounded-card p-2 pb-3 text-left"
          >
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
        ))}
      </div>
    </section>
  );
}
