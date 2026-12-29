# Chalk: project brief

**Job:** anyone who takes an order now and hands it over by a promised date never forgets one or delivers late.

**Who it fits:** tailors, bakers, shoemakers, furniture makers, wig makers, printers, repairers, laundries. The app is the same for all of them; only a few words change (see "One app, many trades").

**First user:** a tailor who sells custom shirts from his Snapchat story, on an iPhone. He is the test case, not the limit. He works every day. Customers reply to his story, then order and pay through WhatsApp, TikTok, calls or in person.

## What version 1 does

| Problem | Answer |
|---|---|
| Forgets to write an order down | Add an order from a photo in under 20 seconds. An 8pm nudge if nothing was added that day. Later, a link where customers enter their own order. |
| Has to remember to check | A 7am notification with what is late, due today and due tomorrow |
| Loses track of dates | Due date fills itself in. The Today screen sorts by it. |
| Rush orders | Own date, yellow label, listed first |
| Busy seasons | Every day shows how many orders are already due |

**Not in version 1:** online payments, customer accounts, inventory, staff, analytics, SMS.

## One app, many trades

On first open the app asks **What do you make?** The answer sets four starting values, all editable in Settings:

| Trade | `item_word` | `details_label` | `usual_days` | `working_days` |
|---|---|---|---|---|
| Clothes | Clothes order | Size and measurements | 5 | every day |
| Cakes | Cake order | Size, flavour and message | 3 | every day |
| Shoes | Shoe order | Size and colour | 5 | every day |
| Furniture | Furniture order | Measurements and material | 14 | every day |
| Something else | Order | Details | 5 | every day |

The days are only starting guesses. The same screen asks "How long does an order usually take?", and working days can be changed in Settings.

- These live in one file, `lib/trades.ts`. Adding a trade means adding one row, not a new screen.
- After first open, no screen checks which trade it is. Screens only read the four values.
- No word from one trade is written into a shared screen, message or database column. Headlines count orders ("2 due today"), so they need no trade word. `item_word` is only the name shown when an order has none.
- The only trade drawings are on First open and the "What do you make?" tiles. Everywhere else shows the business's own photos.
- Not included: custom fields, separate forms per trade, or templates. One free-text details box covers them until real users show otherwise.
- **Check:** switch the trade to Cakes and go through every screen. Outside those two set-up screens, nothing should mention or show shirts.

Each business signs in to its own account and sees only its own orders, so more businesses can join without a redesign.

## Stack: Vite, not Next.js

| Need | Vite + React | Next.js |
|---|---|---|
| Private app behind a home screen icon | Fits | Server rendering goes unused |
| Opens instantly, works with poor signal | Static files cached on the phone | More care needed around server-rendered pages |
| Backend | Supabase does it | Would add a second backend |
| Speed to build | Circle's service worker and push code can be adapted | Would need reworking |

Next.js would win if Chalk needed public pages found on Google. A landing page can be added separately later.

- Vite, React, TypeScript strict, `vite-plugin-pwa` (`injectManifest`)
- Tailwind CSS v4, shadcn/ui, Phosphor icons, Motion
- TanStack Router, TanStack React Query, Zod
- Supabase: Postgres, Auth, Storage, Edge Functions, `pg_cron`
- Vitest for the date logic
- pnpm (Circle uses npm; this is a new project, so it follows the global rules)
- No axios: `supabase-js` makes the requests

**Different from Circle on purpose:** no Dexie and no sync code. Supabase holds the orders, and React Query keeps a saved copy so he can read them offline. Adding an order needs a connection; if saving fails, the form keeps what he typed. This removes the hardest part of Circle.

## Sign-in

Optional for him, but reminders are sent by a server, so the server must know whose orders they are.

1. When setup is saved, the app silently creates a **Supabase anonymous user**. No form. Orders and reminders work straight away.
2. After the first saved order, Settings and one dismissible card offer **Keep my orders safe: Continue with Google**. This uses `linkIdentity`, which keeps the same user and orders.
3. **I already have an account** on first open uses `signInWithOAuth`, for a new phone. If this phone already has orders under an anonymous user, warn before switching.

Google only for now. Sign in with Apple needs a paid Apple developer account.

Without Google, deleting the app or losing the phone loses access to the orders. Say so plainly on the card.

### iPhone rules that shape the first open

- Notifications only work once the app is on the Home Screen, and permission must be asked after a tap.
- The Home Screen app does **not** share storage with Safari. An order added in Safari first may not appear after installing. So in iPhone Safari, **show the install steps before the first order**.
- Google sign-in can be refused inside Snapchat's or TikTok's built-in browser. Detect it and say "Open in Safari".
- Test Google sign-in from the installed app early. It is the riskiest step.

## Screens

1. **Today**: late, today, tomorrow. Rush first in each group. Week board on top. Add is always in the bottom bar. One-tap Ready.
2. **Add order**: photo, customer, standard or rush, ready-by date, where they ordered. Details, price, paid, phone and notes behind one button.
3. **Order**: photo, days left, details, Mark ready / Mark delivered, message or call, edit, cancel.
4. **Orders**: search, filter by To do, Ready, Delivered.
5. **Settings**: what you make, usual days, working days, reminder times, notifications, Google, order link, export CSV.
6. **Order link** `/o/<token>`: the public form (step 5).

## Rules

- Standard due date = order date + `usual_days`, counting only `working_days`. The tailor works every day, so his 5 days run straight through. A baker closed on Sundays skips Sundays. Always editable.
- Rush: he picks the date.
- Late = due date before today **in his time zone**, and still `to_do`. It is calculated, never saved.
- Store due dates as `date`, not a timestamp, so they never shift by a day.
- Once an order is ready it stops counting as late, and shows under "Ready to hand over" until delivered.
- Money is stored in pesewas as whole numbers.

## Data

Every table has row level security: an owner only reads and writes their own rows.

**profiles**: `owner_id` (pk), `business_name`, `item_word`, `details_label`, `usual_days`, `working_days` (list of weekdays), `morning_hour` (7), `evening_hour` (20), `evening_nudge` (true), `timezone` (default `Africa/Accra`), `order_link_token` (null until switched on)

**orders**

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | |
| `owner_id` | uuid | `default auth.uid()` |
| `customer_name` | text | required |
| `item` | text | optional; show `item_word` when empty |
| `speed` | text | `standard`, `rush` |
| `status` | text | `to_do`, `ready`, `delivered`, `cancelled` |
| `source` | text | `snapchat`, `whatsapp`, `instagram`, `tiktok`, `call`, `in_person`, `link`, `other` |
| `ordered_on`, `due_on` | date | required |
| `photo_path`, `phone`, `details`, `notes` | text | optional |
| `price_minor`, `paid_minor` | integer | optional |
| `ready_at`, `delivered_at`, `created_at`, `updated_at` | timestamptz | |

**order_requests** (step 5): `id`, `owner_id`, `customer_name`, `phone`, `item`, `details`, `needed_by`, `created_at`, `handled_at`

**push_subscriptions**, **push_log**, **push_runner**: adapt from Circle's `0008` and `0009` migrations. In `push_log`, make (`owner_id`, `local_date`, `kind`) unique so nothing sends twice.

**Photos**: a private bucket, one folder per `owner_id`, shrunk on the phone first (see Circle's `src/lib/photo.ts`).

## Reminders

`pg_cron` calls one Edge Function every hour. For each owner it checks their local hour:

- **Morning hour:** "2 due today, 1 late", with names. Skip it when nothing is late, due today or due tomorrow.
- **Evening hour:** "Any orders today?" only if nothing was added that day.

Settings has a **Send a test** button.

## Build order

Finish and check each step before starting the next. The prompts are in PROMPTS.md.

| Step | Done when |
|---|---|
| **1. Setup** | The app runs with its structure, theme, bottom bar and empty pages |
| **2. Screens, one by one** | First open and setup, Add order, Today, Order details, Orders, Settings. Each works with real data. |
| **3. Notifications** | A test reaches his iPhone with the app closed, then the 7am message arrives by itself |
| **4. Google sign-in** | Orders survive removing the app and signing back in |
| **5. Order link** | A customer sends an order from Snapchat's browser, he gets a notification and confirms it |

Don't give it to him to rely on until step 3 works. The reminders are the point of the app.

**Then stop.** Give it to him for a week of real orders before adding anything.

**It worked if**, after that week, every order he took is in Chalk and none went late without him knowing.

## Check with him

- He told customers 4-5 **business** days. Chalk counts 5 days in a row, which can be up to 2 days sooner. Is that right?
- Are 7am and 8pm good times?

## Before launch

A quick search found no tailoring or order-tracking app called Chalk; other trades were not searched, but that is not a trademark check. The name is also used by other software, so do a proper check before spending money on it. `chalk.boronlabs.app` would match Circle's address.
