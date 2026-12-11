# Smart Milk Delivery & Customer Management App
## UI/UX Design Document (Stitch Brief)

**Version:** 0.1 (Draft)
**Companion document:** `01_End_to_End_Documentation.md`
**Purpose:** Define the visual and interaction design for the mobile app so it can be produced in Stitch (or a comparable design tool), reviewed with a pilot vendor, and implemented in React Native.

---

## How to Use This Document

1. **Section 1 to 4** set the product context, users and principles. Paste the Stitch prompt in Section 15 along with these sections as context.
2. **Section 5 to 9** define the design system: colours, typography, spacing, components. Create these as Stitch styles or variables first.
3. **Section 10 to 13** define each screen, its states and its interactions. Generate screens one flow at a time.
4. **Section 14** lists the handoff requirements for React Native.
5. **Section 16** lists the usability tests to run with pilot vendors before the design is frozen.

---

## 1. Design Context

### 1.1 What the App Does

A mobile app that replaces a milk vendor's notebook. The vendor records daily deliveries, manages customers, produces monthly bills, and shares them with customers on WhatsApp.

### 1.2 Who Uses It

**The doodhwala (vendor).** Typically:

- Runs a route of 30 to 400 customers, usually on foot or by bicycle or scooter
- Starts work at 4 to 6 AM, when it is still dark or just getting light
- Uses an entry-level Android phone, often with a cracked screen or a low-brightness setting
- Reads Gujarati or Hindi comfortably; reads English numerals and short labels
- Is comfortable with WhatsApp, camera, and UPI, but is not a heavy app user
- May be wearing gloves or have wet hands in winter or during monsoon
- Needs to finish the morning round quickly, often while standing at a gate

**The customer (receiving the statement).** Typically:

- Receives the monthly bill as a WhatsApp message, reads it on the phone
- Wants to know: how much do I owe, how many litres did I get, did my payments count
- Pays by scanning the UPI QR code

### 1.3 Context of Use

| Context | Implication |
|---|---|
| Early morning, dim light | Support dark mode; use high contrast; avoid pure white glare |
| One hand, standing | Primary actions in the lower half of the screen; large tap targets |
| Hurried, repetitive | Fewest taps for the most common action (mark delivered) |
| Poor connectivity | Visible but calm offline state; never block the UI |
| Shared phone (sometimes family) | Clear logout; no sensitive data on lock screen |
| Older or low-literacy user | Icons paired with labels; numerals large; limited text |

---

## 2. Design Goals

1. **Fast daily round.** The vendor can mark an entire morning's deliveries in under 5 minutes for 100 customers.
2. **Trust in the numbers.** Every total can be traced to a day-by-day record. Nothing is hidden.
3. **Calm, not busy.** One primary action per screen. Information density is high only where scanning matters (the daily list and the calendar).
4. **Works without thinking about the network.** Offline is a normal state, not an error.
5. **Feels like the vendor's own tool.** Local language, familiar vocabulary (doodh, hisab), and a warm, practical tone.

---

## 3. Design Principles

| Principle | What it means in practice |
|---|---|
| **One thumb, one tap** | Common actions reachable with the thumb in the bottom third; one tap to mark a delivery |
| **Show the state, not the instruction** | A row shows "1.5 L delivered" rather than asking what happened |
| **Undo beats confirm** | Use a short undo snackbar for reversible actions; confirm only destructive or financial actions (finalising a bill, reversing a payment, archiving a customer) |
| **Numbers are the hero** | Totals and litres are large and high-contrast; labels are small |
| **Language is a first-class choice** | Every string is translated; layouts tested with longer Gujarati and Hindi text |
| **Never blame the user** | Errors describe what happened and what to do, in plain words |
| **Local first, visibly** | The sync status is always one glance away, but never alarming |

---

## 4. Information Architecture

### 4.1 Primary Navigation

Bottom tab bar with four tabs. Left to right, in order of daily use:

| Tab | Icon | Label (EN / GU / HI) | Purpose |
|---|---|---|---|
| Today | Milk bottle or calendar-day | Today / આજે / आज | Daily delivery list |
| Customers | People | Customers / ગ્રાહકો / ग्राहक | Directory and customer detail |
| Billing | Receipt | Billing / બિલ / बिल | Monthly bills, outstanding, payments |
| Settings | Gear | Settings / સેટિંગ્સ / सेटिंग्स | Profile, language, sync, export |

Rule: the tab bar is hidden on full-screen flows (share preview, payment form, PDF viewer) so the primary action is never obscured.

### 4.2 Screen Map

```
Onboarding
  Welcome -> Mobile number -> OTP -> Business profile -> Import customers (optional) -> Today

Today (tab)
  Daily list
    -> Customer row actions (sheet)
    -> Edit quantity (sheet)
    -> Add extra delivery (sheet)
    -> Change date (date picker)
    -> Sync status (sheet)

Customers (tab)
  Customer list
    -> Add customer (form)
    -> Customer detail
         -> Calendar (month)
              -> Day detail (sheet)
         -> Pause (form)
         -> Bills (list) -> Bill detail
         -> Payments (list) -> Record payment (form)
         -> Edit customer (form)
         -> Rate history (list) -> Add rate (form)
         -> Weekly schedule (form)

Billing (tab)
  Month selector
    -> Bills for month (list) -> Bill detail
         -> Preview statement -> Share (WhatsApp)
         -> Finalise (confirm)
    -> Generate bills (confirm)
  Outstanding balances (list)

Settings (tab)
  Business profile
  Language
  Sync and backup
  Export data
  Log out
```

---

## 5. Visual Foundations

### 5.1 Brand Character

- **Calm, clean, dependable.** Think monsoon mist and a well-kept ledger: cool off-white surfaces, crisp white cards, and deep peacock-teal actions.
- Avoid: warm milk-white or yellow tints, busy gradients, glossy effects, heavy illustration, corporate blue-on-white fintech looks.
- Mist as the neutral, peacock teal as the single accent, and near-black ink for text. The canonical token source is `smart_milk_monsoon_teal_design_system.md`; this section summarises it.

### 5.2 Colour Palette

Light theme (default) and dark theme are both required.

**Core tokens**

| Token | Light | Dark | Usage |
|---|---|---|---|
| `color.bg.canvas` | `#F2F5F7` | `#111415` | Screen background (cool mist) |
| `color.bg.surface` | `#FFFFFF` | `#191C1D` | Cards, rows, sheets |
| `color.bg.subtle` | `#ECEEEF` | `#1D2021` | Section headers, inputs |
| `color.text.primary` | `#191C1D` | `#E1E3E4` | Main text |
| `color.text.secondary` | `#40484B` | `#BFC8CC` | Labels, helper text |
| `color.text.onAccent` | `#FFFFFF` | `#FFFFFF` | Text on filled teal |
| `color.border.default` | `#D5DDE1` | `#363B3E` | Dividers, 1px outlines |
| `color.accent.primary` | `#0F5C6E` | `#90D0E5` | Primary actions, active tab, delivered |
| `color.accent.fill` | `#0F5C6E` | `#0F5C6E` | Filled buttons, FAB (white label) |
| `color.accent.pressed` | `#004352` | `#206679` | Pressed or hover state |
| `color.accent.soft` | `#DDF2EA` | `#DDF2EA` | Delivered tint (`delivered-container`; dark text `#124A37` on it) |

Token names above are the app-level aliases; they map to the Material-style roles in the design-system file (`primary` `#004352`, `primary-container` `#0F5C6E`, `surface` `#F2F5F7`, `surface-container-lowest` `#FFFFFF`, `on-surface` `#191C1D`, `outline-variant` `#D5DDE1`, and their dark counterparts).

**Status colours** (always paired with an icon and a text label; never colour alone)

| Status | Light | Dark | Icon | Label (EN) |
|---|---|---|---|---|
| Delivered | `#1F7A5C` | `#90D0E5` | Check | Delivered |
| Skipped | `#9A6B1F` | `#E0B060` | Minus | Skipped |
| Paused | `#5B6C8F` | `#9AB0D6` | Pause | Paused |
| Extra | `#7A3FB0` | `#C49BEA` | Plus | Extra |
| No record | `#8A938D` | `#6C756F` | Dot | Not recorded |
| Error | `#BA1A1A` | `#FFB4AB` | Alert | Error |
| Warning | `#9A6B1F` | `#E0B060` | Triangle | Needs attention |

**Money colours**

- Amount payable (positive, owed): `#BA1A1A` light / `#FFB4AB` dark, used sparingly.
- Credit or fully paid: `#1F7A5C` light / `#90D0E5` dark.
- Neutral totals: `color.text.primary`.

Contrast requirement: all text meets WCAG AA (4.5:1 for body, 3:1 for large text and icons) against its background in both themes.

### 5.3 Typography

**Typefaces**

- **Latin and numerals:** Inter (or Noto Sans for consistent rendering with Indic scripts)
- **Gujarati:** Noto Sans Gujarati
- **Hindi (Devanagari):** Noto Sans Devanagari

Pair Latin and Indic families so line height and x-height feel consistent. Bundle fonts in the app; do not rely on system fonts for Indic scripts.

**Type scale** (base 16 sp; users can scale up to 130%)

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `type.display` | 32 / 40 | 700 | Monthly total on bill |
| `type.title` | 24 / 32 | 700 | Screen titles |
| `type.headline` | 20 / 28 | 600 | Section headers, customer name on detail |
| `type.body` | 16 / 24 | 400 | Default text |
| `type.bodyStrong` | 16 / 24 | 600 | Customer name in list |
| `type.label` | 14 / 20 | 500 | Secondary info, status labels |
| `type.caption` | 12 / 16 | 500 | Calendar day numbers, helper text |
| `type.numeric.lg` | 28 / 36, tabular figures | 700 | Litres on Today header |

Rules:

- Use tabular (fixed-width) numerals for quantities, amounts and calendar day numbers so columns align.
- Do not use all caps for Gujarati or Hindi text.
- Minimum body size 16 sp; minimum caption size 12 sp.
- Line length on statements and long text: 60 to 75 characters.

### 5.4 Spacing, Shape and Elevation

**Spacing scale** (4 pt base): `space.1` 4, `space.2` 8, `space.3` 12, `space.4` 16, `space.5` 20, `space.6` 24, `space.8` 32.

**Corner radius:** `radius.sm` 8, `radius.md` 12, `radius.lg` 16, `radius.pill` 999.

**Elevation:** flat by default. Use a 1 dp border instead of shadows in lists. Shadow only for floating elements (FAB, sheets, snackbars): 2 dp to 8 dp, soft.

**Touch targets:** minimum 48 x 48 dp. Daily list row minimum height 72 dp.

### 5.5 Iconography

- Outline style, 24 dp grid, 2 dp stroke, rounded caps.
- Every icon paired with a label on tabs and primary actions.
- Status icons (check, minus, pause, plus) are defined once and reused everywhere the status appears.

### 5.6 Motion

- Keep motion minimal and purposeful.
- List item state change: 150 ms colour and icon transition.
- Sheet open: 250 ms ease-out.
- Snackbar: 200 ms slide up.
- Respect the system "reduce motion" setting.

---

## 6. Core Components

Each component below should be built once in Stitch and mapped to a React Native component of the same name.

### 6.1 Delivery Row (`DeliveryRow`)

The most-used component in the app.

```
+-------------------------------------------------------------+
| [Route #]  Ramesh Patel                    [ 1.5 L ]  [ ✓ ] |
|            Shop 12, Gate B                  Delivered        |
+-------------------------------------------------------------+
```

- Left: route position (small, secondary)
- Centre: customer name (bodyStrong), address line (label, secondary, one line, truncated)
- Right: quantity (numeric, large) and the status control
- Status control: a segmented control with three icon buttons (Delivered, Skipped, Paused), 44 dp each, fitting within the row
- Tap row body: opens the edit quantity sheet
- Long-press: opens the action sheet (add extra, pause, view history)
- States: default, delivered, skipped, paused, extra attached (shows a small "+0.5 L extra" badge), no record (outlined, neutral), error (red left border and icon)

### 6.2 Quantity Stepper (`QuantityStepper`)

- Large minus and plus buttons (56 dp) with the value in the centre
- Steps of 0.25 L; tap value to type directly
- Limits: 0 to 20 L
- Quick chips below for common values: 0.5, 1, 1.5, 2 (customisable)

### 6.3 Customer Card (`CustomerCard`)

- Name, address, default quantity, rate (for example "₹30 / L")
- Outstanding amount on the right, shown only when greater than zero, in the money colour
- Archive state: greyed, with "Archived" label

### 6.4 Month Calendar (`MonthCalendar`)

- 7-column grid, Sunday to Saturday (or Monday to Sunday; choose per pilot feedback)
- Each cell: day number (caption) and a status marker
- Status markers: filled dot for delivered, outlined circle for skipped, pause bar for paused, small plus for extra, empty for no record
- Each cell also shows litres for delivered days when space allows (on larger phones)
- Today's cell has an accent ring
- Header: month name, previous and next month chevrons, month total in `type.numeric.lg`
- Tapping a day opens the Day Detail sheet

### 6.5 Bill Summary Card (`BillSummary`)

```
+-----------------------------------------+
|  November 2026                          |
|  Ramesh Patel                           |
|                                         |
|  Total milk        42.50 L              |
|  Rate              ₹30.00 / L           |
|  Amount for month  ₹1,275.00            |
|  Previous balance  ₹150.00              |
|  Payments received –₹1,000.00           |
|  ─────────────────────────────          |
|  Amount payable    ₹425.00   (display) |
+-----------------------------------------+
```

- The payable amount is the largest number on the card
- Line items align on a right column with tabular numerals
- If rate changed during the month, show "₹30.00 to ₹32.00 / L" with a tap to expand the breakdown

### 6.6 Status Chip (`StatusChip`)

- Pill shape, icon plus label, status colour as background tint with matching text
- Used on bills (Draft, Finalised), customer (Active, Archived), sync (Synced, Pending, Offline, Attention)

### 6.7 Primary Button, Secondary Button, Text Button

- Primary: filled accent, `color.text.onAccent` label, 52 dp height, full width on forms
- Secondary: outlined, accent border and text, 52 dp
- Text: accent text, 48 dp minimum touch target
- Destructive: filled error colour, used only for irreversible actions with confirmation

### 6.8 Bottom Sheet (`ActionSheet`)

- Used for: row actions, quantity edit, day detail, sync status, date picker alternative
- Drag handle at top, dismiss on swipe or tap outside
- Maximum height 80 percent of screen
- Primary action at the bottom, within thumb reach

### 6.9 Floating Action Button (`AddFab`)

- Present on Customers (add customer) and Today (add extra delivery)
- 56 dp, accent, bottom right, 16 dp from edges, above the tab bar
- Hidden while a sheet is open

### 6.10 Sync Indicator (`SyncPill`)

- Compact pill in the top app bar on Today
- States per Section 10.8 of the technical doc: Synced (quiet grey check), Syncing (animated dots), Offline (amber cloud-off), Attention (amber alert with count), Error (red with "Tap to retry")
- Tap opens the Sync sheet with last synced time, pending count, and a Sync now button

### 6.11 Snackbar and Undo (`UndoSnackbar`)

- Appears at the bottom, above the tab bar
- Message and "Undo" action, visible for 5 seconds
- Used when: a delivery status is changed, a quantity is changed, a customer is archived

### 6.12 Empty States (`EmptyState`)

- Simple line illustration or icon, one headline, one sentence, one primary action
- Examples: no customers yet ("Add your first customer"), no deliveries today ("Nothing to deliver today. Add a customer to get started."), no bills generated ("Generate bills at the end of the month").

### 6.13 Form Field (`Field`)

- Label above the field (never placeholder-only)
- Input height 52 dp, `radius.md`, 1 dp border, accent border on focus
- Helper text below in label style; error text in error colour with an icon
- Numeric fields use a numeric keypad; mobile fields use the phone keypad
- Clear button inside the field when it has text

---

## 7. Screens: Onboarding

### 7.1 Welcome

- Purpose: introduce the app in one line and start setup
- Content: app name, one-line promise ("Your milk records, in your pocket"), illustration of a milk bottle and a simple calendar
- Language selector at top right, showing current language with a dropdown (Gujarati, Hindi, English)
- Primary button: "Get started"

### 7.2 Enter Mobile Number

- Title: "Your mobile number"
- Field: +91 prefix (fixed) and 10-digit input with numeric keypad
- Helper: "We will send a one-time code by SMS."
- Primary button: "Send code" (disabled until 10 digits entered)
- Error state: "Enter a valid 10-digit mobile number."

### 7.3 Enter OTP

- Title: "Enter the code"
- Subtitle: "Sent to +91 98XXX XX123" (masked)
- Six separate digit boxes, auto-advance, auto-submit when complete
- Resend link with 30-second countdown
- Error: "That code is not correct. Please try again."
- Loading state on verify

### 7.4 Business Profile Setup

- Title: "Tell us about your business"
- Fields: Your name (required), Business name (optional), Address (optional), UPI ID (required for payments, with example `name@bank`)
- Helper text under UPI ID: "Customers will pay to this UPI ID using the QR code on their bill."
- Language is already set; change link available
- Primary button: "Continue"

### 7.5 Import Customers (Optional)

- Title: "Add your customers"
- Options: "Pick from phone contacts" (when permission granted), "Add one by one", "Skip for now"
- Contacts picker: multi-select list with search; selected count in the footer; "Add 12 customers"
- After import, each customer needs default quantity and rate; a "Set up later" option sends them to the Customers list with a badge "Needs setup"

---

## 8. Screens: Today (Daily Delivery)

### 8.1 Purpose

Record the day's deliveries quickly. This is the most important screen in the app and must be designed with the most care.

### 8.2 Layout

```
+-----------------------------------------------+
| ‹   Sat, 8 Dec 2026  ›        [● Synced]      |  <- App bar with date nav and sync pill
+-----------------------------------------------+
|  Delivered 62/84 · 91.5 L     Pending 22        |  <- Summary strip (sticky)
|  [ Mark rest delivered ]                       |
+-----------------------------------------------+
|  Search or filter (chips: All · Pending · Done)|
+-----------------------------------------------+
|  1  Ramesh Patel        1.5 L    [✓][–][⏸]    |
|  2  Sunita Shah         1.0 L    [✓][–][⏸]    |
|  3  Kiran Desai         2.0 L    [✓][–][⏸]    |
|  ...                                           |
+-----------------------------------------------+
|                                    [ + Extra ] |  <- FAB
+-----------------------------------------------+
|  Today   Customers   Billing   Settings        |  <- Tab bar
+-----------------------------------------------+
```

### 8.3 Behaviour

- **Default filter:** "Pending" shows only customers without a recorded status for the day. This is the vendor's working list. "All" is available.
- **Marking delivered:** one tap on the check. Row animates to delivered, quantity turns green, undo snackbar appears. The list does not reorder while the vendor is working; the row stays in place.
- **Skipped / Paused:** one tap; quantity becomes 0 with the status label. Undo snackbar.
- **Quantity change:** tap the row body; the Edit quantity sheet opens with the stepper and quick chips pre-filled with the customer's default.
- **Extra delivery:** from the FAB or row long-press, choose customer, quantity, and note. Extra appears as a separate badge on the row ("+0.5 L extra").
- **Mark rest delivered:** confirmation sheet listing the count ("Mark 22 remaining customers as delivered at their usual quantity?"). Does not overwrite skipped or paused entries.
- **Date navigation:** swipe left and right on the list, or tap the date to open a date picker. Future dates show a "Planned" banner and disallow marking delivered.
- **Past date editing:** allowed, but if the month is finalised, the row shows a lock icon and a message on tap: "This month is finalised. Changes will be added to next month's bill."
- **Pull to refresh:** triggers a sync.
- **Paused customers** appear in the list with a paused status and are not counted in the pending total.

### 8.4 States

| State | Presentation |
|---|---|
| Loading | Skeleton rows (no spinner), using local data; should be instant |
| Empty (no customers) | EmptyState: "Add your first customer" with primary action |
| Empty (all done) | Success state: "All deliveries recorded for today." with a subtle check, and a link to view the summary |
| Offline | Sync pill shows Offline; no other change; everything works |
| Sync attention | Sync pill shows count; tapping opens resolution list |

### 8.5 Summary Strip

- Shows: delivered count out of total, total litres delivered, pending count
- Sticky at the top of the list
- Numbers update instantly on each change

### 8.6 Accessibility

- Each row is a single focusable unit with a descriptive label: "Ramesh Patel, 1.5 litres, delivered"
- Status buttons have labels, not just icons
- Minimum row height ensures touch targets are at least 48 dp

---

## 9. Screens: Customers

### 9.1 Customer List

- Search bar at top with placeholder "Search name or mobile"
- Sort and filter: default sort by route order; options: name, outstanding amount; filter: Active, Archived, Needs setup
- Each row uses `CustomerCard`
- FAB: Add customer
- Empty state: "No customers yet. Add your first customer to start."

### 9.2 Add or Edit Customer (Form)

Sections, each with a clear heading:

1. **Details:** Name (required), Mobile (optional, 10 digits), Address (optional, multiline)
2. **Milk:** Default quantity (stepper, 0.25 L steps), Rate per litre (₹, required), Rate effective from (default today)
3. **Billing:** Rounding (None, Nearest rupee), Show UPI QR on bill (toggle, default on)
4. **Route:** Route order (number, optional; or drag-to-reorder in the list)

- Save button fixed at the bottom
- Unsaved change prompt when leaving
- Archive action at the bottom in destructive style, with confirmation

### 9.3 Customer Detail

Header:

- Name (headline), address (label), mobile with a call icon (opens dialler) and a WhatsApp icon (opens chat)
- Current rate and default quantity
- Outstanding amount (large, in money colour if owed)

Quick actions row (four equal buttons): **Calendar**, **Pause**, **Record payment**, **Edit**.

Sections below (tabs or segmented control): **This month**, **Bills**, **Payments**, **Rates**.

- **This month:** compact calendar with litres total
- **Bills:** list of bills with status chips
- **Payments:** list with date, amount, mode
- **Rates:** list with effective dates; add rate

### 9.4 Customer Calendar

- Opens full screen from the customer detail
- Month header with chevrons and month total (`type.numeric.lg`)
- `MonthCalendar` component
- Legend below the grid: Delivered, Skipped, Paused, Extra, Not recorded (icon and label each)
- Tapping a day opens the Day Detail sheet:
  - Date and day name
  - Status (with chip)
  - Quantity
  - Extra (if any)
  - Buttons: Change status, Edit quantity, Add extra
- Long-press a day range (optional, Phase 1.1): add a pause from that day

### 9.5 Pause Form

- Title: "Pause deliveries"
- Date range picker: start date (default today), end date (default: start + 1 day); a quick chip "Next 7 days"
- Customers: this customer pre-selected; option to add more customers (multi-select)
- Preview line: "Ramesh Patel will not receive milk from 10 Dec to 14 Dec. 5 days will not be billed."
- Primary button: "Save pause"
- Existing pauses listed with an end or cancel action

### 9.6 Payment Form

- Title: "Record payment"
- Amount (₹, numeric keypad, large)
- Date (default today)
- Mode: segmented control with icons: Cash, UPI, Other
- Reference (optional, visible when UPI is selected): "UPI reference number"
- Bill (optional): select the bill this payment is for; default "Oldest unpaid"
- Primary button: "Save payment"
- Success: snackbar "Payment recorded." and return to previous screen

---

## 10. Screens: Billing

### 10.1 Billing Home

- Header: month selector (dropdown chevron), defaulting to the previous month once the month has ended, otherwise the current month
- Summary card: total billed for the month, total collected, total outstanding (three numbers in a row)
- Primary action (when there are draft or no bills): "Generate bills for November" with a confirmation sheet showing the count of customers
- Segmented control: **Bills**, **Outstanding**
  - Bills: list of customers with amount payable and status chip (Draft, Finalised, Paid)
  - Outstanding: customers with balance owed, sorted by amount, with a "Send reminder" action that opens the share flow with a short message

### 10.2 Bill Detail

Structure from top to bottom:

1. Header: customer name, billing period, status chip
2. `BillSummary` card
3. Daily breakdown: a compact list grouped by week, showing each day's status and litres (tap to expand)
4. Payments in period
5. Adjustments (if any), with reason text
6. Sticky bottom action bar:
   - If draft: **Finalise** (primary) and **Share preview** (secondary)
   - If finalised: **Share on WhatsApp** (primary) and **Show QR** (secondary)

### 10.3 Finalise Confirmation

- Title: "Finalise this bill?"
- Body: "After this, the bill for Ramesh Patel for November cannot be changed. Any future corrections will appear on the next bill."
- Buttons: "Cancel" (secondary), "Finalise" (primary)

### 10.4 Statement Preview and Share

- Full-screen preview of the generated statement (PDF rendered as images, or an HTML preview of the same content)
- Top bar: back, "Statement", share icon
- Bottom bar: **Share on WhatsApp** (primary), **Save to phone** (secondary)
- Share opens the system share sheet with the file attached; the vendor selects WhatsApp
- Helper text under share button: "Opens WhatsApp with the statement attached. Select the customer and send."

### 10.5 UPI QR Sheet

- Shows: QR code (large, at least 240 dp square, with a white quiet zone, including in dark mode)
- Below: payable amount, vendor UPI ID with copy button, customer name
- Helper: "Ask the customer to scan with any UPI app."
- Brightness hint: "Increase screen brightness for easier scanning." (shown once)

### 10.6 Outstanding Balances

- Each row: customer name, amount owed (money colour), days since last bill
- Action: "Remind" opens share flow with prefilled text; "Record payment" opens Payment form
- Total at the top

---

## 11. Screens: Settings

- **Business profile:** edit name, business name, address, UPI ID, contact number
- **Language:** list of three options with native names: ગુજરાતી (Gujarati), हिन्दी (Hindi), English. Changing language applies immediately without restart.
- **Sync and backup:** last synced time, pending changes count, Sync now, Last backup time, Restore from backup (with confirmation)
- **Export data:** choose CSV or backup file; choose date range; share or save
- **Statement footer:** optional custom text shown on every statement (for example, "Thank you for your trust. Contact: 98XXX XXXXX")
- **About:** app version, privacy notice, terms, feedback
- **Log out:** confirmation; warns if there are unsynced changes ("3 changes are not synced yet. Sync first?")

---

## 12. Shared Patterns

### 12.1 Confirmation Rules

| Action | Pattern |
|---|---|
| Change a delivery status | Undo snackbar (5 s) |
| Change a quantity | Undo snackbar |
| Mark rest delivered | Confirm sheet with count |
| Finalise bill | Confirm dialog |
| Archive customer | Confirm dialog |
| Reverse payment | Confirm dialog with amount |
| Log out with unsynced data | Warning sheet |

### 12.2 Feedback Messages

Write messages as plain sentences in the vendor's language.

| Situation | EN | GU (example) | HI (example) |
|---|---|---|---|
| Saved | Saved. | સાચવ્યું. | सेव हो गया। |
| Offline saved | Saved on your phone. It will sync when you are online. | ફોનમાં સાચવ્યું. ઇન્ટરનેટ મળતા સિંક થશે. | फ़ोन में सेव हुआ। इंटरनेट आने पर सिंक होगा। |
| Sync failed | Could not sync. Tap to try again. | સિંક થઈ શક્યું નહીં. ફરી પ્રયાસ કરવા ટેપ કરો. | सिंक नहीं हो पाया। दोबारा कोशिश करने के लिए टैप करें। |

Translations shown are examples for layout testing only. Final copy must be reviewed by a native speaker (see the technical document, Section 14.3).

### 12.3 Error Pattern

Every error has three parts: what happened, what it means for the vendor, and what to do next.

Example: "Payment not saved. Your phone is offline. It will be saved and sent when you reconnect."

---

## 13. Statement Design (Customer-Facing)

The statement is what the customer sees in WhatsApp. It is a separate visual artefact and must be designed to read clearly on a phone without zooming.

### 13.1 Format

- A single portrait page, A5 proportion, or a tall image sized for mobile reading (width 720 px)
- Single column, large numerals, minimal decoration
- Brand: vendor's business name at the top; the app name only in a small footer ("Generated with ...")

### 13.2 Layout

```
--------------------------------------------------
  [Business name]                     November 2026
  [Vendor name] · [Mobile]
--------------------------------------------------
  Customer: Ramesh Patel
  Shop 12, Gate B

  Summary
  Milk delivered           42.50 L
  Rate                     ₹30.00 / L
  Amount for November      ₹1,275.00
  Previous balance         ₹150.00
  Payments received       –₹1,000.00
  -------------------------------------------
  Amount to pay            ₹425.00

  Day by day
  [Compact calendar grid, litres shown per delivered day]
  Legend: ● Delivered  ○ Skipped  ▮ Paused  + Extra

  Payments
  03 Nov   Cash    ₹500.00
  18 Nov   UPI     ₹500.00

--------------------------------------------------
  Scan to pay with any UPI app
  [ UPI QR ]     UPI ID: name@bank
  Footer text set by vendor
--------------------------------------------------
  Generated 1 Dec 2026
--------------------------------------------------
```

### 13.3 Statement Rules

- Numbers right-aligned in a single column
- Currency with two decimals; Indian digit grouping
- No more than two type sizes plus the headline
- Language follows the vendor's setting; Gujarati or Hindi fonts embedded
- The QR block has a white background and a clear quiet zone regardless of theme
- The statement must be legible at 100% zoom on a 5.5-inch screen

---

## 14. Handoff to React Native

### 14.1 Deliverables From Design

1. Stitch project with: colour and type styles (or Figma tokens export), all components in Section 6, all screens in Sections 7 to 11, statement template, empty and error states, both themes, and the three languages.
2. Token file exported as JSON (`design-tokens.json`) with the names from Section 5, to be converted into a theme module in the app.
3. Annotated flows for: first login, mark a day's deliveries, record an extra, finalise and share a bill, record a payment.
4. Icon set as SVG with names matching Section 5.5.
5. Asset list with sizes for each illustration, for `@2x` and `@3x`.

### 14.2 Token Mapping

| Design token | React Native implementation |
|---|---|
| `color.*` | `theme/colors.ts` with `light` and `dark` objects; a `useTheme()` hook |
| `type.*` | `theme/typography.ts`; font family chosen per script by a `useFont(locale)` helper |
| `space.*` | `theme/spacing.ts` |
| `radius.*` | `theme/radius.ts` |

### 14.3 Component Mapping

Each design component maps to one React Native component in `src/components/`:

| Design component | RN component | Notes |
|---|---|---|
| DeliveryRow | `DeliveryRow.tsx` | Use `FlashList` for the list; memoise rows |
| QuantityStepper | `QuantityStepper.tsx` | Hold-to-repeat on plus and minus |
| CustomerCard | `CustomerCard.tsx` | |
| MonthCalendar | `MonthCalendar.tsx` | Pure view; data from domain layer |
| BillSummary | `BillSummary.tsx` | Receives computed values only |
| StatusChip | `StatusChip.tsx` | |
| Buttons | `Button.tsx` (variants) | |
| ActionSheet | `ActionSheet.tsx` | `@gorhom/bottom-sheet` |
| AddFab | `AddFab.tsx` | |
| SyncPill | `SyncPill.tsx` | Driven by sync store |
| UndoSnackbar | `Snackbar.tsx` | Custom, with undo callback |
| EmptyState | `EmptyState.tsx` | |
| Field | `Field.tsx` | Wraps `TextInput` with label and error |

### 14.4 Accessibility Implementation Notes

- Set `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` on every interactive component.
- Support `allowFontScaling` and test at 130%.
- Test with TalkBack on Android.
- Use `accessibilityLiveRegion` on the summary strip so totals are announced when they change.

### 14.5 Assets and Fonts

- Bundle fonts: Inter (or Noto Sans), Noto Sans Gujarati, Noto Sans Devanagari, in regular, medium, semibold and bold.
- Use `expo-font` and load before first render.
- Export icons as SVG and use `react-native-svg`.

### 14.6 Design Review Checklist (Before Build Starts)

- [ ] Every string has a key and translations for gu, hi, en
- [ ] Every status uses colour, icon and label
- [ ] Every touch target is at least 48 dp
- [ ] Dark theme has been designed for every screen
- [ ] Long Gujarati and Hindi strings tested in every button and list row
- [ ] Empty, loading, offline, and error states exist for every screen
- [ ] Statement preview reviewed at 100% zoom on a 5.5-inch device
- [ ] Confirmation rules in Section 12.1 applied consistently

---

## 15. Stitch Prompt Pack

Use these prompts in sequence. Each prompt assumes the design system from Sections 5 and 6 has been created first.

### 15.1 Design System Prompt

```
Create a mobile design system for "Smart Milk", a milk delivery
management app for Indian milk vendors. Calm, clean, dependable tone,
inspired by monsoon mist and a well-kept ledger. Primary accent: deep
peacock teal #0F5C6E (dark mode #90D0E5), white labels on filled teal.
Canvas: cool mist #F2F5F7 (dark #111415) with pure white cards #FFFFFF
(dark #191C1D) and 1px #D5DDE1 outlines. Ink text #191C1D. Outline
icons, 24dp grid, rounded corners 12dp, flat surfaces with 1dp borders.
Typeface: Inter for Latin and numerals, Noto Sans Gujarati and Noto Sans
Devanagari for Indic scripts. Include light and dark themes, a type scale
(display 32, title 24, headline 20, body 16, label 14, caption 12),
tabular numerals for quantities and money, and status colours: delivered
green, skipped amber, paused slate blue, extra purple, error red. Every
status must pair colour with an icon and a label. Minimum touch target
48dp.
```

### 15.2 Components Prompt

```
Using the Smart Milk design system, create these components:
(1) a delivery row with customer name, address line, quantity on the
right, and a three-button segmented control for Delivered, Skipped and
Paused; (2) a quantity stepper with 56dp plus and minus buttons, value
in the centre in large numerals, steps of 0.25 L, and quick chips for
0.5, 1, 1.5, 2 litres; (3) a month calendar grid, Sunday first, with
status markers per day and a month total header; (4) a bill summary
card with a right-aligned numeric column and a bold amount payable;
(5) status chips; (6) a bottom action sheet with drag handle.
```

### 15.3 Today Screen Prompt

```
Design the "Today" screen for a milk vendor. Top app bar with a date
navigator (previous and next arrows, date in the centre) and a sync
status pill on the right. Below: a sticky summary strip showing
"Delivered 62 of 84", "91.5 L" and "Pending 22", with a secondary
button "Mark rest delivered". Then a filter row with chips: All,
Pending, Done. Then a scrolling list of delivery rows. Bottom right: an
extra delivery floating button. Bottom tab bar with Today, Customers,
Billing, Settings. Show the list with a mix of delivered, skipped,
paused, and not-yet-recorded rows. Light theme, then dark theme.
Bottom third of the screen holds primary actions for one-handed use.
```

### 15.4 Customer Calendar Prompt

```
Design the customer calendar screen. Header: customer name, back arrow,
previous and next month chevrons, month name, and the month total in
large numerals (for example 42.50 L). Below: a month grid, Sunday first,
with day numbers and status markers: filled dot for delivered with
litres shown, outlined circle for skipped, pause bar for paused, small
plus for extra, empty for no record. Today has an accent ring. Under the
grid: a legend with icons and labels. Show a bottom sheet for a selected
day with status, quantity, extra and actions. Provide a Gujarati version
of the header and legend.
```

### 15.5 Billing and Statement Prompt

```
Design the billing home screen with a month selector, a three-number
summary (billed, collected, outstanding), a segmented control for Bills
and Outstanding, and a list of customers with amount payable and status
chips. Then design the bill detail screen with a bill summary card, a
daily breakdown grouped by week, payments, and a sticky bottom action
bar with Finalise and Share preview. Then design a portrait statement
(A5 proportion, 720px wide) for WhatsApp with business header, customer
name, summary block, day-by-day calendar grid with legend, payments
list, and a UPI QR block with a white background and quiet zone.
```

### 15.6 Onboarding Prompt

```
Design the onboarding flow: welcome screen with language selector
(Gujarati, Hindi, English), mobile number entry with +91 prefix and
numeric keypad, six-box OTP entry with auto-advance and resend countdown,
business profile setup with a UPI ID helper line, and an optional
customer import screen with multi-select contact list and "Set up later"
option. Keep each screen to one primary action.
```

---

## 16. Usability Testing Plan

### 16.1 Goals

- Confirm the daily round can be completed quickly by a real vendor.
- Confirm the statement is understood by customers without explanation.
- Identify language and layout issues in Gujarati and Hindi.

### 16.2 Method

- Test with 5 to 8 vendors across the pilot group, plus 4 to 6 customers for statement comprehension.
- Sessions held on the vendor's own phone where possible, at their route, early morning if feasible.
- Use paper prototypes first (printed screens from Stitch), then clickable prototypes.

### 16.3 Tasks

| # | Task | Success measure |
|---|---|---|
| T1 | Mark today's first 10 deliveries | Completed in under 60 seconds with no help |
| T2 | Record an extra 0.5 L for one customer | Completed without help; extra is visible on the calendar |
| T3 | Pause a customer for 5 days | Completed; vendor can state the dates |
| T4 | Find how many litres a customer received last month | Found in under 20 seconds |
| T5 | Generate and share the monthly bill | Shared to WhatsApp without help |
| T6 | Record a cash payment | Completed; outstanding amount updated |
| T7 | Use the app with airplane mode on | Can mark deliveries; sync indicator shows offline |

### 16.4 Customer Comprehension Test

Show the statement to customers and ask:

1. How many litres were you given this month?
2. How much do you need to pay now?
3. Did your payments count?
4. How would you pay?

Target: 4 out of 5 customers answer all four correctly without explanation.

### 16.5 Exit Criteria for Design Freeze

- All T1 to T7 tasks meet success measures on at least 4 of 5 vendors.
- Customer comprehension target met.
- No Gujarati or Hindi layout breaks on the entry-level Android device.

---

## 17. Open Design Questions

| ID | Question | Notes |
|---|---|---|
| DQ-01 | Week start: Sunday or Monday on calendars? | Test with pilot vendors |
| DQ-02 | Western or Gujarati/Hindi numerals on screens and statements? | Also tracked as OQ-05 in the technical doc |
| DQ-03 | Should the Today list be sorted by route order or alphabetically by default? | Depends on OQ-07 |
| DQ-04 | Is the statement best as a PDF, an image, or both? | Image is easier to view in WhatsApp; PDF is better for printing |
| DQ-05 | Do vendors prefer one-tap status or a stepper-first flow for quantity changes? | Test in T1 and T2 |
| DQ-06 | Should "Mark rest delivered" be a Phase 1 feature or move to Phase 1.1? | Useful but risky if misused |
| DQ-07 | Is a dark theme needed in Phase 1, or can it wait? | Early-morning use suggests yes; confirm with pilot |
| DQ-08 | Icon style for vendors with lower literacy: icon-only or icon plus label everywhere? | Current plan: icon plus label |

---

## 18. Appendix: Screen Inventory

| # | Screen | Section | Priority |
|---|---|---|---|
| 1 | Welcome | 7.1 | P1 |
| 2 | Enter mobile | 7.2 | P1 |
| 3 | Enter OTP | 7.3 | P1 |
| 4 | Business profile | 7.4 | P1 |
| 5 | Import customers | 7.5 | P2 |
| 6 | Today | 8 | P1 |
| 7 | Edit quantity sheet | 8.3 | P1 |
| 8 | Extra delivery sheet | 8.3 | P1 |
| 9 | Date picker | 8.3 | P1 |
| 10 | Customer list | 9.1 | P1 |
| 11 | Add or edit customer | 9.2 | P1 |
| 12 | Customer detail | 9.3 | P1 |
| 13 | Customer calendar | 9.4 | P1 |
| 14 | Day detail sheet | 9.4 | P1 |
| 15 | Pause form | 9.5 | P1 |
| 16 | Payment form | 9.6 | P1 |
| 17 | Billing home | 10.1 | P1 |
| 18 | Bill detail | 10.2 | P1 |
| 19 | Finalise confirmation | 10.3 | P1 |
| 20 | Statement preview and share | 10.4 | P1 |
| 21 | UPI QR sheet | 10.5 | P1 |
| 22 | Outstanding balances | 10.6 | P1 |
| 23 | Settings (all sub-screens) | 11 | P1 |
| 24 | Statement template | 13 | P1 |
| 25 | Weekly schedule form | 9.3 (Rates) | P2 |
| 26 | Restore from backup | 11 | P2 |

P1 = required for pilot. P2 = required for production release.
