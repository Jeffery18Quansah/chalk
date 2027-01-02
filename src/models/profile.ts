import type { TradeId } from "@/lib/trades";
import type { ThemeId } from "@/lib/theme";

/** 0 = Sunday … 6 = Saturday, the same numbering as JavaScript's Date.getDay(). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** One row of the profiles table. */
export interface ProfileModel {
  owner_id: string;
  business_name: string | null;
  /** What the business makes (migration 0016). Sets starting words and examples. */
  trade: TradeId;
  item_word: string;
  details_label: string;
  usual_days: number;
  working_days: Weekday[];
  /** The most orders it can finish in a day, or null for no limit. */
  max_per_day: number | null;
  morning_hour: number;
  evening_hour: number;
  evening_nudge: boolean;
  timezone: string;
  /** Not used any more: links live in order_links (migration 0013). */
  order_link_token: string | null;
  /** Shown on the order link. Null means not shown. */
  deposit_minor: number | null;
  rush_fee_minor: number | null;
  theme: ThemeId;
  /** Text customers when their order is marked ready. */
  ready_text: boolean;
  created_at: string;
  updated_at: string;
}
