import type { OrderSpeed } from "@/models/order";
import type { Weekday } from "@/models/profile";

// Dates here are always "YYYY-MM-DD" strings, matching the database's `date` columns.
// Doing the maths in UTC means a date never shifts by a day because of the phone's clock.

const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** Today's date where the business is, e.g. "2026-12-29". */
export function todayIn(timezone: string, now: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: string, days: number): string {
  const next = toUtcDate(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function weekdayOf(date: string): Weekday {
  return toUtcDate(date).getUTCDay() as Weekday;
}

function isWorkingDay(date: string, workingDays: Weekday[]): boolean {
  return workingDays.length === 0 || workingDays.includes(weekdayOf(date));
}

/** Orders already due on each date, e.g. { "2026-12-31": 4 }. */
export type DueCounts = Record<string, number>;

/** A day is full once it has as many orders due as the business can finish. No limit means never full. */
export function isFullDay(date: string, counts: DueCounts | undefined, maxPerDay: number | null): boolean {
  return maxPerDay !== null && counts !== undefined && (counts[date] ?? 0) >= maxPerDay;
}

/** The next `count` working days, starting with `from` itself if it is one. `skip` leaves out days such as full ones. */
function workingDaysFrom(from: string, count: number, workingDays: Weekday[], skip: (date: string) => boolean = () => false): string[] {
  const days: string[] = [];
  let date = from;
  while (days.length < count) {
    if (isWorkingDay(date, workingDays) && !skip(date)) days.push(date);
    date = addDays(date, 1);
  }
  return days;
}

/** Order date + usual days, counting only working days. */
export function standardDueDate(orderedOn: string, usualDays: number, workingDays: Weekday[]): string {
  let date = orderedOn;
  let counted = 0;
  while (counted < usualDays) {
    date = addDays(date, 1);
    if (isWorkingDay(date, workingDays)) counted += 1;
  }
  return date;
}

interface ReadyByChoicesInput {
  speed: OrderSpeed;
  today: string;
  usualDays: number;
  workingDays: Weekday[];
  /** Orders already due per date. Unknown (e.g. offline) means no day counts as full. */
  counts?: DueCounts;
  maxPerDay?: number | null;
}

/**
 * The three quick dates under "Ready by". Standard starts at the standard date and skips full days;
 * rush starts today and keeps full days, because a rush order is squeezed in on purpose.
 */
export function readyByChoices({ speed, today, usualDays, workingDays, counts, maxPerDay = null }: ReadyByChoicesInput): string[] {
  if (speed === "rush") return workingDaysFrom(today, 3, workingDays);
  return workingDaysFrom(standardDueDate(today, usualDays, workingDays), 3, workingDays, (date) => isFullDay(date, counts, maxPerDay));
}

/** "Today", or a short day and date like "Wed 30". */
export function dayLabel(date: string, today: string): string {
  if (date === today) return "Today";
  const utc = toUtcDate(date);
  return `${weekdayNames[utc.getUTCDay()]} ${utc.getUTCDate()}`;
}
