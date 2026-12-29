# Chalk design language

Before apps, shops wrote their orders on a blackboard: who, what, by when, then a tick when it was done. Chalk is that board on a phone. It works the same for a tailor, a baker or a carpenter.

See it: open `preview/index.html`. Those screens use the exact values below.

**Kept from Circle:** Bricolage Grotesque and Figtree, pill buttons, large rounded cards, bottom sheets, bottom tabs, one coloured band on main screens.
**Chalk's own:** plum, the week board, the days strip, and the chalk-and-tick logo.

## Principles

1. **The next deadline comes first.** Opening the app answers "what do I make now?" without a tap.
2. **Adding takes under 20 seconds.** Photo, name, speed, save. Everything else is optional.
3. **The photo carries the trade.** The app stays neutral, and each business's own photos make it theirs.
4. **Yellow means rush, and nothing else.** If yellow appears elsewhere, it stops being a signal.
5. **Few words.** Name the thing and the date.

## Fits any trade

- No tape measures, stitches, whisks or other trade tools in the interface.
- Trade drawings appear only on First open and the "What do you make?" tiles. First open shows several trades together.
- Headlines count orders: "2 due today", never "2 shirts due today".
- The details label comes from Settings, such as "Size and measurements" or "Size, flavour and message".
- Test new screens with a tailor's orders and a baker's orders.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `page` | `#FFFFFF` | `#171016` | Background |
| `surface` | `#F6F2F5` | `#261C24` | Cards, inputs |
| `ink` | `#1E141C` | `#F4EFF3` | Main text |
| `ink-soft` | `#5A4D57` | `#C6B9C3` | Second line of text |
| `ink-faint` | `#6C5F69` | `#A5979F` | Tabs, placeholders |
| `line` | `#E5DCE2` | `#3D3039` | Dividers, unfilled days |
| `brand-text` | `#5B2150` | `#E9AEDB` | Links, active tab, selected outline |
| `brand-soft` | `#F5E4F0` | `#43243C` | Selected background |
| `late` | `#BF3328` | `#FF8070` | Late orders, destructive actions |
| `late-soft` | `#FBE4E1` | `#3B1F1D` | Background behind late text |

Same in both modes:

| Token | Value | Use |
|---|---|---|
| `brand` | `#5B2150` | Top band, app icon |
| `brand-deep` | `#3D1236` | Week board, pressed buttons |
| `chalk` | `#FFB3C6` | The logo's tick and illustrations. Never text. |
| `rush` | `#FFD23F` | Rush orders only, always with `#1E141C` text |

The main button is `brand` with white text in light mode, and `#E9AEDB` with `#1E141C` text in dark mode.

Name tokens by job (`brand`), never by colour (`plum`), so the colour can change in one place. Never show a state by colour alone: late says "1 day late" and rush says "Rush".

## Type

Install `@fontsource-variable/bricolage-grotesque` and `@fontsource-variable/figtree`. No other fonts, including handwriting or chalk-style ones.

| Role | Font | Size / weight |
|---|---|---|
| Screen headline | Bricolage | 34px / 700, tracking -0.02em |
| Order name on its page | Bricolage | 26px / 700 |
| Section heading | Bricolage | 20px / 600 |
| Card title, buttons | Figtree | 16px / 600 |
| Body, inputs | Figtree | 16-17px / 400 (under 16px, iPhone zooms in on inputs) |
| Second line | Figtree | 14px / 400 |
| Tab labels, pills | Figtree | 12px / 600-700 |

Use tabular numbers for counts and money.

## Shape and spacing

- Side padding 20px. Gap between cards 10px. Content width stops at 448px (`max-w-md`).
- Radius: buttons and chips full, inputs 16px, cards 20px, large photo and sheets 28px.
- Main buttons 54px high, inputs 52px, nothing tappable under 44px.
- Cards are flat. Only sheets get a shadow.

## Signature pieces

**Week board** (Today). A darker panel inside the band with the next seven days. Each day has its number of unfinished orders and chalk tally marks, one stroke per order. The fifth stroke crosses the first four. Past five, keep the bundle and let the number tell the rest. Rush orders are yellow strokes and come first. Tap a day to see its orders.

**Days strip** (order page). One block per day from order date to due date, filled as days pass. For more than 10 days, draw one continuous bar. When late, fill it all and show the late text above. The days left are always written out too.

**Add in the bottom bar.** Always visible, and never covering an order. Label it "Add order" for screen readers.

## Logo

A stick of chalk finishing a tick: written down, then done.

| File | Use |
|---|---|
| `logo/chalk-horizontal.svg` | On white or light |
| `logo/chalk-horizontal-on-plum.svg` | On the band, and in dark mode |
| `logo/chalk-symbol.svg`, `chalk-symbol-on-plum.svg` | Small spaces |
| `logo/chalk-app-icon.svg` | Favicon |
| `logo/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Installed app |

Keep clear space of half the symbol's height around it. Don't recolour, tilt or outline it. The wordmark is already shapes, so it needs no font.

## Icons and motion

- Phosphor (`@phosphor-icons/react`), Regular weight, Fill for the active tab. The preview's icons are hand-drawn stand-ins.
- Motion shows what changed: sheets slide up, a finished card slides away, and a new order draws its tally stroke. 0.2-0.3s.
- With reduced motion on, use a short fade.

## Every screen needs

- **Loading:** skeletons in the shape of the real cards
- **Empty:** one line and the button that fixes it, e.g. "Nothing due today" and Add order
- **Error:** what failed and Try again. A failed save keeps everything they typed.
- **Success:** a short toast, with Undo when an order is marked ready or delivered

## Words

| Say | Not |
|---|---|
| Add order, Save order | Create, Submit |
| Late | Overdue |
| Rush | Priority, Express |
| Ready, Delivered | Completed, Fulfilled |

## Checked

Measured in the preview: every text and background pair tested is at least 4.5:1 in both modes (lowest is 4.65:1, late on late-soft). Nothing overflows at 375px. Not checked: a real iPhone, or real product photos.
