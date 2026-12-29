# Prompts for VS Code

Open the project folder that contains `chalk-v2` in VS Code. Send these one at a time, and check each result before sending the next.

## 1. Set up the project

```text
Set up the project for Chalk, an installable phone web app that tracks orders and delivery dates for people who make things to order. This step is setup and structure only. Don't build any screens yet.

Read these first:
- chalk-v2/BRIEF.md: what the app does, the stack, the data and the rules
- chalk-v2/DESIGN.md: colours, fonts, spacing and components
- chalk-v2/preview/index.html: how each screen should look
Ignore the folder named chalk if it exists. It is an old version.

You can also read C:\Users\quans\OneDrive\Desktop\circle, my earlier app, to see how I set up the PWA and Supabase. Never edit it, and don't copy its Dexie or sync code.

Set up, in this folder's root and without changing chalk-v2:
1. Vite, React and strict TypeScript with pnpm.
2. Tailwind CSS v4 and shadcn/ui, with the DESIGN.md colours for light and dark, and the two fonts.
3. TanStack Router with empty placeholder pages for: first open, what do you make, today, orders, order details, add order, settings. Put route strings in src/paths.ts.
4. The bottom bar layout: Today, Orders, Settings and the Add button.
5. TanStack React Query, and one Supabase client in src/lib/supabase.ts that shows a clear message when its keys are missing.
6. vite-plugin-pwa with the logo and icons copied from chalk-v2/logo into public/.
7. Folders from my global rules (models, services, hooks, schemas, lib, components/ui), created only when they have a real file in them.
8. The first Supabase migration for the profiles and orders tables and the private photo bucket, with row level security. Write the file only. I will run it.
9. Vitest, .gitignore, .env.example with names only, and a short README.

Before you start, show me the folder structure you plan to create and wait for my OK.

When finished, run the type check, tests and build. Then tell me what works, what is only a placeholder, and the exact Supabase steps I need to do. Then stop. We will build the screens one by one.
```

## 2. The screens, one by one

Start each one with this, and replace the last line with one from the table:

```text
Build one screen only, then stop.

Read chalk-v2/BRIEF.md and chalk-v2/DESIGN.md again, and match this screen in chalk-v2/preview/index.html. If the screen isn't in the preview, follow DESIGN.md and tell me your layout before coding. Reuse what we already have. Connect it to real Supabase data, not sample data. Handle loading, empty, error with retry, and dark mode. If saving fails, keep what was typed.

Run the type check, tests and build, open it at iPhone size, then tell me what changed and what I should test.

The screen:
```

| Order | Paste as the last line |
|---|---|
| 1 | `First open and "What do you make?". Create the anonymous Supabase user when setup is saved. In iPhone Safari, show how to add the app to the Home Screen before setup.` |
| 2 | `Add order. Include the photo, shrunk before upload, and the due date rules with tests written first. The due counts under each date must be real.` |
| 3 | `Today, with the late, today, tomorrow and ready to hand over groups, the week board, and one-tap Ready with Undo.` |
| 4 | `Order details, with the days strip, mark ready, mark delivered, edit, cancel, and message or call.` |
| 5 | `Orders, with search and filters for To do, Ready and Delivered.` |
| 6 | `Settings, with what you make, usual days, working days, reminder times and CSV export. Leave notifications and Google for the next steps.` |

## 3. After the screens

**Notifications**

```text
Add notifications from chalk-v2/BRIEF.md, then stop. Adapt the working code in C:\Users\quans\OneDrive\Desktop\circle (src/sw.ts, src/lib/push.ts, supabase/functions/_shared/webpush.ts, migrations 0008 and 0009). Read it, never edit it.

Do "Send a test" in Settings first and wait for me to confirm it reaches the iPhone with the app closed. Then add the morning and evening reminders. Neither may ever be sent twice in one day. Test the message choice and hour check as plain functions.
```

**Google sign-in**

```text
Add "Continue with Google" from chalk-v2/BRIEF.md, then stop. It must keep the orders already on the phone, and signing in on another phone must show them. Handle cancelling, a Google account already in use, and someone who would lose orders by switching. Give me the exact Supabase and Google steps, and how to test it on the iPhone.
```

**Order link**

```text
Add the customer order link from chalk-v2/BRIEF.md, then stop. Match "Order link" in the preview. Make it a small separate page like Circle's view.html. It must never be able to read orders or requests. Validate on the server and limit repeated submissions. Handle a switched-off link, no connection and double taps.
```
