// Rules for the customer order link, shared by the order-link Edge Function and the order page
// (src/order-link). One file, so the page and the server can never disagree.
// No imports on purpose: Deno and Vite both load it as it is.
// The date maths matches src/lib/due-dates.ts; src/lib/order-link-rules.test.ts checks they agree.

/** 0 = Sunday … 6 = Saturday. */
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  const next = toUtcDate(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

function isWorkingDay(date: string, workingDays: Weekday[]): boolean {
  return workingDays.length === 0 || workingDays.includes(toUtcDate(date).getUTCDay() as Weekday);
}

interface LinkDateInput {
  today: string;
  usualDays: number;
  workingDays: Weekday[];
  /** Unfinished orders due per date. */
  counts: Record<string, number>;
  maxPerDay: number | null;
}

/** The date a standard order from the link would be ready: usual working days from today, skipping full days. */
export function linkStandardDate({ today, usualDays, workingDays, counts, maxPerDay }: LinkDateInput): string {
  let date = today;
  let counted = 0;
  while (counted < usualDays) {
    date = addDays(date, 1);
    if (isWorkingDay(date, workingDays)) counted += 1;
  }
  while (!isWorkingDay(date, workingDays) || (maxPerDay !== null && (counts[date] ?? 0) >= maxPerDay)) {
    date = addDays(date, 1);
  }
  return date;
}

export const LINK_LIMITS = { name: 80, item: 120, details: 1000 } as const;

/** Whether customers can use a link today: it's on, and its end date (if any) hasn't passed. */
export function linkIsOpen(link: { is_on: boolean; ends_on: string | null }, today: string): boolean {
  return link.is_on && (link.ends_on === null || today <= link.ends_on);
}

export interface OrderRequestFields {
  requestId: string;
  customerName: string;
  phone: string;
  item: string;
  details: string;
  speed: "standard" | "rush";
  /** Only for rush: the date the customer needs it. Standard orders get the standard date. */
  neededBy: string | null;
}

export type FieldErrors = Partial<Record<keyof OrderRequestFields, string>>;

type Checked = { ok: true; value: OrderRequestFields & { neededBy: string } } | { ok: false; errors: FieldErrors };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * Checks what a customer sent. Messages are written for the customer.
 * `standardDate` is the date a standard order would get; rush ("Sooner") must be before it.
 */
export function checkOrderRequest(input: unknown, { today, standardDate }: { today: string; standardDate: string }): Checked {
  const body = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const errors: FieldErrors = {};

  const requestId = text(body.requestId);
  const customerName = text(body.customerName).replace(/\s+/g, " ");
  const phone = text(body.phone);
  const item = text(body.item);
  const details = text(body.details);
  const speed = body.speed === "rush" ? "rush" : body.speed === "standard" ? "standard" : null;
  const neededByText = text(body.neededBy);

  if (!uuidPattern.test(requestId)) errors.requestId = "Something went wrong. Reload the page and try again.";

  if (customerName === "") errors.customerName = "Enter your name";
  else if (customerName.length > LINK_LIMITS.name) errors.customerName = `At most ${LINK_LIMITS.name} letters`;

  const digits = phone.replace(/\D/g, "");
  if (phone === "") errors.phone = "Enter your phone number, so they can reach you";
  else if (!/^[\d\s+()-]+$/.test(phone) || digits.length < 9 || digits.length > 15) errors.phone = "Enter a phone number like 024 123 4567";

  if (item.length > LINK_LIMITS.item) errors.item = `At most ${LINK_LIMITS.item} letters`;
  if (details.length > LINK_LIMITS.details) errors.details = `At most ${LINK_LIMITS.details} letters`;
  if (item === "" && details === "") errors.item = "Say what you'd like";

  if (!speed) errors.speed = "Choose when you need it";

  let neededBy = standardDate;
  if (speed === "rush") {
    if (!datePattern.test(neededByText)) errors.neededBy = "Pick the date you need it";
    else if (neededByText < today) errors.neededBy = "Pick today or a later date";
    else if (neededByText >= standardDate) errors.neededBy = "That's not sooner. Choose the standard time instead.";
    else neededBy = neededByText;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { requestId, customerName, phone, item, details, speed: speed!, neededBy } };
}
