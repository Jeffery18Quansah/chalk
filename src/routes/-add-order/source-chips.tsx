import ChoiceButton from "@/components/choice-button";
import type { OrderSource } from "@/models/order";

const sources: { value: OrderSource; label: string }[] = [
  { value: "snapchat", label: "Snapchat" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "call", label: "Call" },
  { value: "in_person", label: "In person" },
  { value: "other", label: "Other" },
];

interface SourceChipsInterface {
  value: OrderSource | null;
  onChange: (source: OrderSource | null) => void;
}

/** Optional. Tap the chosen one again to clear it. */
export default function SourceChips({ value, onChange }: SourceChipsInterface) {
  return (
    <fieldset className="mt-[18px]">
      <legend className="mb-2 block text-[15px] font-semibold">Where did they order?</legend>
      <div className="flex flex-wrap gap-2">
        {sources.map((source) => (
          <ChoiceButton
            key={source.value}
            selected={value === source.value}
            onClick={() => onChange(value === source.value ? null : source.value)}
            className="h-11 rounded-full px-[15px] text-[15px]"
          >
            {source.label}
          </ChoiceButton>
        ))}
      </div>
    </fieldset>
  );
}
