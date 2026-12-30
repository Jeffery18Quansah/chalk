// The morning and evening reminders, as plain functions so they can be tested without a server.
// push-reminders runs these for every business each time pg_cron calls it.

export type ReminderKind = "morning" | "evening";

export interface ReminderProfile {
  morning_hour: number;
  evening_hour: number;
  evening_nudge: boolean;
  timezone: string;
}

export interface ReminderOrder {
  customer_name: string;
  due_on: string;
}

export interface ReminderMessage {
  title: string;
  body: string;
}

const FALLBACK_TIMEZONE = "Africa/Accra";

/** The date ("2026-12-30") and hour (0–23) where the business is. A bad time zone falls back to Ghana. */
export function localDateAndHour(timezone: string, now: Date = new Date()): { date: string; hour: number } {
  const read = (zone: string) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    return { date: `${part("year")}-${part("month")}-${part("day")}`, hour: Number(part("hour")) };
  };

  try {
    return read(timezone);
  } catch {
    return read(FALLBACK_TIMEZONE);
  }
}

/** Which reminder this hour is for, if any. If both hours are the same, the morning one wins. */
export function reminderForHour(hour: number, profile: ReminderProfile): ReminderKind | null {
  if (hour === profile.morning_hour) return "morning";
  if (hour === profile.evening_hour && profile.evening_nudge) return "evening";
  return null;
}

export function addOneDay(date: string): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

/** "Ama", "Ama and Kofi", "Ama, Kofi and Esi", "Ama, Kofi, Esi and 2 more". */
function nameList(names: string[]): string {
  const shown = names.slice(0, 3);
  const more = names.length - shown.length;
  if (more > 0) return `${shown.join(", ")} and ${more} more`;
  if (shown.length === 1) return shown[0];
  return `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

/**
 * The morning reminder: "2 due today, 1 late" with the customers' names.
 * `orders` are the business's to-do orders. Returns null when nothing is late, due today or due tomorrow.
 */
export function morningMessage(orders: ReminderOrder[], today: string): ReminderMessage | null {
  const tomorrow = addOneDay(today);
  const names = (keep: (o: ReminderOrder) => boolean) =>
    orders
      .filter(keep)
      .sort((a, b) => a.due_on.localeCompare(b.due_on))
      .map((o) => o.customer_name.trim());

  const late = names((o) => o.due_on < today);
  const dueToday = names((o) => o.due_on === today);
  const dueTomorrow = names((o) => o.due_on === tomorrow);

  if (!late.length && !dueToday.length && !dueTomorrow.length) return null;

  const titleParts: string[] = [];
  if (dueToday.length) titleParts.push(`${dueToday.length} due today`);
  if (late.length) titleParts.push(`${late.length} late`);
  const title = titleParts.length ? titleParts.join(", ") : `${dueTomorrow.length} due tomorrow`;

  const lines: string[] = [];
  if (late.length) lines.push(`Late: ${nameList(late)}.`);
  if (dueToday.length) lines.push(`Today: ${nameList(dueToday)}.`);
  if (dueTomorrow.length) lines.push(`Tomorrow: ${nameList(dueTomorrow)}.`);

  return { title, body: lines.join(" ") };
}

/** True when any of these times (ISO strings) falls on `today` where the business is. */
export function addedOn(today: string, createdAts: string[], timezone: string): boolean {
  return createdAts.some((at) => localDateAndHour(timezone, new Date(at)).date === today);
}

/** The evening nudge. Only sent when nothing was added that day. */
export function eveningMessage(addedToday: boolean): ReminderMessage | null {
  if (addedToday) return null;
  return { title: "Any orders today?", body: "Nothing added yet today. Add any that came in so you don't forget them." };
}
