import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { switchTradeWords, trades, type TradeId } from "@/lib/trades";
import type { ProfileModel, Weekday } from "@/models/profile";
import TextField from "@/components/order-form/text-field";
import { settingsFormSchema } from "@/schemas/settings";
import { useProfile, useUpdateProfile } from "@/hooks";
import { applyTheme, type ThemeId } from "@/lib/theme";
import ChoiceButton from "@/components/choice-button";
import { Button } from "@/components/ui/button";
import { todayIn } from "@/lib/due-dates";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

import NotificationsSection from "./-settings/notifications-section";
import OrderLinkSection from "./-settings/order-link-section";
import ExportButton from "./-settings/export-button";
import ThemeSection from "./-settings/theme-section";

export const Route = createFileRoute("/_tabs/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  // hooks
  const { data: profile } = useProfile();

  if (!profile) return null;

  // Keyed by updated_at so the form starts fresh from the saved profile after each save.
  return <SettingsForm key={profile.updated_at} profile={profile} />;
}

interface Draft {
  businessName: string;
  trade: TradeId;
  itemWord: string;
  detailsLabel: string;
  usualDays: string;
  maxPerDay: string;
  workingDays: Weekday[];
  morningHour: number;
  eveningHour: number;
  eveningNudge: boolean;
  timezone: string;
  theme: ThemeId;
  readyText: boolean;
}

const weekdays: { value: Weekday; short: string; long: string }[] = [
  { value: 1, short: "Mon", long: "Monday" },
  { value: 2, short: "Tue", long: "Tuesday" },
  { value: 3, short: "Wed", long: "Wednesday" },
  { value: 4, short: "Thu", long: "Thursday" },
  { value: 5, short: "Fri", long: "Friday" },
  { value: 6, short: "Sat", long: "Saturday" },
  { value: 0, short: "Sun", long: "Sunday" },
];

const hours = Array.from({ length: 24 }, (_, hour) => hour);

function draftFrom(profile: ProfileModel): Draft {
  return {
    businessName: profile.business_name ?? "",
    trade: profile.trade ?? "other",
    itemWord: profile.item_word,
    detailsLabel: profile.details_label,
    usualDays: String(profile.usual_days),
    maxPerDay: profile.max_per_day === null ? "" : String(profile.max_per_day),
    workingDays: [...profile.working_days].sort(),
    morningHour: profile.morning_hour,
    eveningHour: profile.evening_hour,
    eveningNudge: profile.evening_nudge,
    timezone: profile.timezone,
    theme: profile.theme ?? "plum",
    readyText: profile.ready_text ?? true,
  };
}

function SettingsForm({ profile }: { profile: ProfileModel }) {
  // state
  const [draft, setDraft] = useState<Draft>(() => draftFrom(profile));
  const [showErrors, setShowErrors] = useState(false);

  // hooks
  const updateProfile = useUpdateProfile();

  // variables
  const phoneTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftFrom(profile));
  const parsed = settingsFormSchema.safeParse({ ...draft, usualDays: Number(draft.usualDays) });
  const errors: Record<string, string> = {};
  if (showErrors && !parsed.success) {
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  }

  // effect
  useEffect(() => {
    // Show the picked colour straight away; leaving without saving goes back to the saved one.
    applyTheme(draft.theme);
    return () => applyTheme(profile.theme);
  }, [draft.theme, profile.theme]);

  // functions
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const chooseTrade = (trade: TradeId) => {
    const words = switchTradeWords(draft.trade, trade, { ...draft, usualDays: Number(draft.usualDays) });
    setDraft((current) => ({ ...current, trade, itemWord: words.itemWord, detailsLabel: words.detailsLabel, usualDays: String(words.usualDays) }));
  };

  const toggleDay = (day: Weekday) =>
    update("workingDays", draft.workingDays.includes(day) ? draft.workingDays.filter((d) => d !== day) : [...draft.workingDays, day].sort());

  const save = () => {
    if (!parsed.success) {
      haptic("warning");
      return setShowErrors(true);
    }
    const form = parsed.data;

    updateProfile.mutate(
      {
        business_name: form.businessName,
        trade: draft.trade,
        item_word: form.itemWord,
        details_label: form.detailsLabel,
        usual_days: form.usualDays,
        max_per_day: form.maxPerDay,
        working_days: form.workingDays as Weekday[],
        morning_hour: form.morningHour,
        evening_hour: form.eveningHour,
        evening_nudge: form.eveningNudge,
        timezone: form.timezone,
        theme: draft.theme,
        ready_text: draft.readyText,
      },
      {
        onError: () => haptic("warning"),
        onSuccess: () => {
          haptic("success");
          toast.success("Settings saved");
        },
      },
    );
  };

  return (
    <main className="mx-auto max-w-md px-6 pt-[calc(env(safe-area-inset-top)+32px)] pb-8">
      <h1 className="type-headline">Settings</h1>

      <section>
        <h2 className="type-section mt-10">What you make</h2>
        <TextField
          id="business-name"
          label="Business name"
          placeholder="Optional"
          value={draft.businessName}
          onChange={(value) => update("businessName", value)}
          error={errors.businessName}
        />
        <fieldset className="mt-6" aria-describedby="trade-help">
          <legend className="mb-2.5 block text-[15px] font-semibold">What do you make?</legend>
          <div className="grid grid-cols-3 gap-2">
            {trades.map((trade) => (
              <ChoiceButton
                key={trade.id}
                selected={draft.trade === trade.id}
                onClick={() => chooseTrade(trade.id)}
                className="min-h-11 rounded-input px-2 py-2 text-sm leading-tight"
              >
                {trade.label}
              </ChoiceButton>
            ))}
          </div>
          <p id="trade-help" className="mt-2.5 text-sm text-ink-soft">
            Sets the words below and the examples on your links. Words you changed yourself stay as they are.
          </p>
        </fieldset>
        <TextField
          id="item-word"
          label="Name for an order"
          value={draft.itemWord}
          onChange={(value) => update("itemWord", value)}
          error={errors.itemWord}
        />
        <p className="mt-2 text-sm text-ink-soft">Shown when an order has no description.</p>
        <TextField
          id="details-label"
          label="Label for details"
          value={draft.detailsLabel}
          onChange={(value) => update("detailsLabel", value)}
          error={errors.detailsLabel}
        />
      </section>

      <section>
        <h2 className="type-section mt-10">How long orders take</h2>
        <TextField
          id="usual-days"
          label="Usual days for a standard order"
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          value={draft.usualDays}
          onChange={(value) => update("usualDays", value)}
          error={errors.usualDays}
        />

        <TextField
          id="max-per-day"
          label="Most orders you can finish in a day"
          type="number"
          inputMode="numeric"
          min={1}
          max={999}
          placeholder="No limit"
          value={draft.maxPerDay}
          onChange={(value) => update("maxPerDay", value)}
          error={errors.maxPerDay}
        />
        <p className="mt-2 text-sm text-ink-soft">New orders skip days that are full. Rush orders can still go on them.</p>

        <fieldset className="mt-6" aria-describedby="working-days-help">
          <legend className="mb-2.5 block text-[15px] font-semibold">Working days</legend>
          <div className="grid grid-cols-7 gap-2">
            {weekdays.map((day) => (
              <ChoiceButton
                key={day.value}
                selected={draft.workingDays.includes(day.value)}
                onClick={() => toggleDay(day.value)}
                aria-label={day.long}
                className="h-11 rounded-input text-sm"
              >
                {day.short}
              </ChoiceButton>
            ))}
          </div>
          <p id="working-days-help" className={cn("mt-2.5 text-sm", errors.workingDays ? "font-semibold text-late" : "text-ink-soft")}>
            {errors.workingDays ?? "Standard due dates skip the days you're closed."}
          </p>
        </fieldset>
      </section>

      <section>
        <h2 className="type-section mt-10">Reminders</h2>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <HourSelect id="morning-hour" label="Morning summary" value={draft.morningHour} onChange={(hour) => update("morningHour", hour)} />
          <HourSelect id="evening-hour" label="Evening nudge" value={draft.eveningHour} onChange={(hour) => update("eveningHour", hour)} />
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={draft.eveningNudge}
          onClick={() => {
            haptic();
            update("eveningNudge", !draft.eveningNudge);
          }}
          className="mt-4 flex min-h-[60px] w-full items-center justify-between gap-4 rounded-input bg-surface px-4 py-3 text-left"
        >
          <span>Nudge me in the evening if nothing was added</span>
          <span aria-hidden="true" className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", draft.eveningNudge ? "bg-action" : "bg-line")}>
            <span
              className={cn("absolute top-0.5 size-6 rounded-full bg-page shadow transition-transform", draft.eveningNudge ? "translate-x-[22px]" : "translate-x-0.5")}
            />
          </span>
        </button>

        <p className="mt-3.5 text-sm text-ink-soft">
          Times are in {draft.timezone.replace(/_/g, " ")}.
        </p>
        {phoneTimezone && phoneTimezone !== draft.timezone && (
          <button type="button" onClick={() => update("timezone", phoneTimezone)} className="mt-1 min-h-11 text-left text-sm font-semibold text-brand-text">
            Use this phone's time zone ({phoneTimezone.replace(/_/g, " ")})
          </button>
        )}
      </section>

      <section>
        <h2 className="type-section mt-10">Texts to customers</h2>
        <button
          type="button"
          role="switch"
          aria-checked={draft.readyText}
          onClick={() => {
            haptic();
            update("readyText", !draft.readyText);
          }}
          className="mt-4 flex min-h-[60px] w-full items-center justify-between gap-4 rounded-input bg-surface px-4 py-3 text-left"
        >
          <span>Text customers when their order is ready</span>
          <span aria-hidden="true" className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", draft.readyText ? "bg-action" : "bg-line")}>
            <span
              className={cn("absolute top-0.5 size-6 rounded-full bg-page shadow transition-transform", draft.readyText ? "translate-x-[22px]" : "translate-x-0.5")}
            />
          </span>
        </button>
        <p className="mt-3.5 text-sm text-ink-soft">One SMS when you tap Ready, to the phone number on the order. Undo within a few seconds and nothing is sent.</p>
      </section>

      <OrderLinkSection />

      <ThemeSection tradeId={draft.trade} value={draft.theme} onChange={(theme) => update("theme", theme)} />

      <NotificationsSection />

      <section>
        <h2 className="type-section mt-10 mb-4">Your orders</h2>
        <ExportButton itemWord={profile.item_word} today={todayIn(profile.timezone)} />
      </section>

      {dirty && (
        <div className="sticky bottom-(--bar-space) -mx-6 mt-8 grid gap-3 bg-page px-6 pt-4 pb-4">
          {updateProfile.isError && (
            <div role="alert" className="rounded-card bg-late-soft p-4 text-late">
              <p className="font-semibold">Couldn't save. Your changes are still here.</p>
              <p className="mt-1 text-sm break-words">{updateProfile.error.message}</p>
            </div>
          )}
          <Button className="w-full text-[17px]" onClick={save} disabled={updateProfile.isPending}>
            {updateProfile.isPending ? "Saving…" : updateProfile.isError ? "Try again" : "Save changes"}
          </Button>
        </div>
      )}
    </main>
  );
}

interface HourSelectInterface {
  id: string;
  label: string;
  value: number;
  onChange: (hour: number) => void;
}

function HourSelect({ id, label, value, onChange }: HourSelectInterface) {
  return (
    <div>
      <label htmlFor={id} className="mb-2.5 block text-[15px] font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-[52px] w-full rounded-input bg-surface px-4 text-[17px] tabular-nums"
      >
        {hours.map((hour) => (
          <option key={hour} value={hour}>
            {String(hour).padStart(2, "0")}:00
          </option>
        ))}
      </select>
    </div>
  );
}
