# Smart Milk — Frozen Domain Rules (Phase 1)

Source of truth for business logic. Ported from the validated browser MVP (`app.js`) and the spec (`01_End_to_End_Documentation.md`).

## Entities
- **Vendor**: id, name, businessName, mobile, address, upiId, language (`en|hi|gu`), footer.
- **Customer**: id, vendorId, name, mobile, address, defaultQty (L, 0.25 steps), weeklySchedule (weekday->qty override), rate (via rate cards), rounding (`inherit|none|nearest_rupee`), showUpiQr, routeOrder, startDate, endDate?, isArchived.
- **RateCard**: id, customerId, ratePerLitre, effectiveFrom. Rate for a date = latest card where `effectiveFrom <= date`.
- **Pause**: id, customerIds[], startDate, endDate, note, cancelledAt. Active pause applies when date is within range and not cancelled.
- **DeliveryEntry**: id, customerId, deliveryDate, status (`delivered|skipped|paused`), qty, isExtra, note, source, version. One regular entry per customer/day; extras are separate entries (`isExtra=true`, status delivered).
- **Bill**: id, customerId, periodStart/end (month), totalQty, amountDue, previousBalance, adjustments, paymentsInPeriod, roundingDiff, amountPayable, status (`draft|finalised|void`), lines[], finalisedAt.
- **Payment**: id, customerId, billId?, amount, mode (`cash|upi|other`), paidOn, reference.
- **Adjustment**: id, customerId, billId?, targetMonth?, amount (+/-), reason, appliedToBillId?.

## Delivery resolution (per customer/day)
1. If a regular delivery entry exists -> use it (source=record).
2. Else if an active pause exists -> `paused`, qty 0.
3. Else if date is in future (or “today” in daily UI before marking) -> `planned`, qty = scheduled qty.
4. Else (past unrecorded day) -> auto-resolve as `delivered`, qty = scheduled qty (for billing/calendar). 
   - Scheduled qty = weeklySchedule[weekday] if set, else defaultQty.

## Billing (monthly)
- Period = calendar month `[monthStart, monthEnd]`.
- Skip days before `customer.startDate` / after `customer.endDate`.
- For each day: if resolved status is `delivered` and qty>0, add line `qty * rateFor(date)`. Add extras as separate delivered lines at that date’s rate.
- `amountDue = sum(lines)`.
- `previousBalance` = outstanding carried from last finalised bill before period (latest finalised bill’s `amountPayable` minus payments made after that bill period but before this period). MVP-safe: if no prior finalised bill, negative of pre-period payments.
- `adjustments` = unapplied adjustments for customer/month (including corrections targeted at this month).
- `paymentsInPeriod` = payments with `paidOn` inside period (displayed; also reflected in payable).
- `amountPayable = amountDue + previousBalance + adjustments - paymentsInPeriod`.
- Rounding: if mode is `nearest_rupee` (customer or vendor default), round payable to nearest whole rupee; store `roundingDiff = rounded - payable`; apply rounding last.
- Generate = create draft or refresh draft; never overwrite a finalised bill.

## Finalisation & locking
- Finalising recomputes totals, sets `status=finalised`, stamps `finalisedAt`, marks targeted adjustments applied.
- A finalised bill’s lines/amounts are immutable.
- Editing a delivery in a finalised month does **not** rewrite the bill: create an **Adjustment** (delta amount) targeted to the next/open month; keep the delivery history entry (and record audit). UI warns “Bill is locked. Adjustment added to next bill.”

## Payments & outstanding
- Payment may link to a bill; if linked to a draft bill, refresh draft.
- Outstanding (customer) = latest finalised bill `amountPayable` minus payments after that bill period + pending (unapplied) adjustments. (No finalised bill => minus all payments + pending adjustments.)

## Sync / offline (target)
- Local-first writes; append to outbox.
- Idempotent upserts by entity id + version.
- Server authoritative on conflict; client keeps both and surfaces “Needs attention”.
- Money/qty use decimal-safe values (NUMERIC in Postgres, integer paise/canonical decimal in API).

## Status display (must)
Always show **color + icon + label** (never color alone).
Delivered=green/check, Skipped=amber/block, Paused=slate/pause, Extra=purple/add, Planned=neutral/schedule, Draft=teal/edit, Finalised=green/lock.