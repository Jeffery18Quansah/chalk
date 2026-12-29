import { useState } from "react";

import ChoiceButton from "@/components/choice-button";
import { dayLabel } from "@/lib/due-dates";
import { shortCount } from "@/lib/format";

interface ReadyByPickerInterface {
  choices: string[];
  today: string;
  value: string | null;
  onChange: (date: string) => void;
  counts: Record<string, number> | undefined;
  countsFailed: boolean;
  onRetryCounts: () => void;
  error?: string | null;
}

/** Three quick dates and Other. Each shows how many unfinished orders are already due that day. */
export default function ReadyByPicker({ choices, today, value, onChange, counts, countsFailed, onRetryCounts, error }: ReadyByPickerInterface) {
  // state
  const [otherOpen, setOtherOpen] = useState(value !== null && !choices.includes(value));

  // functions
  const dueText = (date: string) => {
    if (countsFailed) return "";
    if (!counts) return "…";
    return `${shortCount(counts[date] ?? 0)} due`;
  };

  const otherValue = otherOpen ? value : null;

  return (
    <fieldset className="mt-6" aria-describedby={error ? "ready-by-error" : undefined}>
      <legend className="mb-2.5 block text-[15px] font-semibold">Ready by</legend>
      <div className="grid grid-cols-4 gap-2.5">
        {choices.map((date) => (
          <ChoiceButton
            key={date}
            selected={!otherOpen && value === date}
            onClick={() => {
              setOtherOpen(false);
              onChange(date);
            }}
            className="min-h-14 rounded-input py-2.5 text-[15px]"
          >
            {dayLabel(date, today)}
            <small className="block text-[13px] font-medium text-ink-soft tabular-nums [[aria-pressed=true]_&]:text-inherit">
              {dueText(date)}
            </small>
          </ChoiceButton>
        ))}
        <ChoiceButton selected={otherOpen} onClick={() => setOtherOpen(true)} className="min-h-14 rounded-input py-2.5 text-[15px]">
          {otherValue ? dayLabel(otherValue, today) : "Other"}
          <small className="block text-[13px] font-medium text-ink-soft tabular-nums [[aria-pressed=true]_&]:text-inherit">
            {otherValue ? dueText(otherValue) : "pick date"}
          </small>
        </ChoiceButton>
      </div>

      {otherOpen && (
        <div className="mt-5">
          <label htmlFor="ready-by-date" className="mb-2.5 block text-[15px] font-semibold">
            Ready-by date
          </label>
          <input
            id="ready-by-date"
            type="date"
            min={today}
            value={otherValue ?? ""}
            onChange={(event) => event.target.value && onChange(event.target.value)}
            className="h-[52px] w-full rounded-input bg-surface px-4 text-[17px]"
          />
        </div>
      )}

      {countsFailed && (
        <p className="mt-2 text-sm text-ink-soft">
          Couldn't load how many are due.{" "}
          <button type="button" onClick={onRetryCounts} className="min-h-11 font-semibold text-brand-text">
            Try again
          </button>
        </p>
      )}
      {error && (
        <p id="ready-by-error" data-error className="mt-2 text-sm font-semibold text-late">
          {error}
        </p>
      )}
    </fieldset>
  );
}
