# Smart Milk – Team Test Build (Android)

**File:** `smart-milk.apk` (Android 7.0+, **arm64** phones only)

> Signed with a development key so it installs on any test phone. It is **not** a Play Store build.

## Install
1. Copy `smart-milk.apk` to the phone (WhatsApp/Drive/USB).
2. Tap it → allow "Install unknown apps" for whichever app opened it.
3. Open **Smart Milk** (teal milk-drop icon).

> On first launch the branded welcome screen stays up so you can pick a language — **English**, **हिंदी**, or **ગુજરાતી**. Tap **Get started** to enter. On later launches it advances by itself after a moment.

> **Demo contact numbers:** the sample vendor and customers use two test numbers only — **9427149323** and **9714741372** — so trying the share flow cannot message a real customer.

## Languages (EN / हिंदी / ગુજરાતી)
- Change language on the welcome screen or in **Settings → Language**; the whole app, tab bar and status chips switch immediately.
- Customer names have optional Hindi/Gujarati spellings. Add or edit them in the customer form; the preview chips show what each language will display. A dashed chip means it falls back to the English name.
- Bills and the shared PDF are generated in the selected language.

## Bill formats (choose with a sample)
The app ships two printable bill designs. Pick one in **Settings → Bill format**; each option shows a sample of the layout before you choose.

- **Modern invoice** – a clean A4 statement with a header, itemised lines, rate/amount columns, a totals panel and the UPI ID.
- **Traditional ledger** – a Gujarati-style dairy ledger with two side-by-side half-month panels, **તા. / સવાર / સાંજ** (date / morning / evening) columns, per-panel litre totals, paid/balance and a signature line. Regular deliveries appear in the morning column and extras in the evening column.

You can also switch the format directly on an open bill: the **Bill format** card sits just above **Share bill as PDF**. The choice is saved on the phone and used for the next PDF.

## What to test (offline)
The app is offline-first: everything is saved on the phone in SQLite, so no network is needed.

1. **Add a customer** – English name plus optional Hindi/Gujarati names, mobile, default qty (litres). Check the name preview chips.
2. **Set a rate** – e.g. ₹60/L effective from a date.
3. **Today** – mark deliveries delivered/skipped; use ‹ › to change the day; quantity can differ per day.
4. **Pause** – on a customer, add a pause date range, confirm those days become "paused".
5. **Monthly calendar** – tap days to toggle delivered/skipped; check the status dots.
6. **Generate a bill** for the month, then **Finalise** it.
7. **After finalising**, edit a delivery in that month – the day keeps its locked value and a localized message appears ("Bill is locked. Adjustment added to next bill."). Generate next month's bill to see the adjustment.
8. **Share bill as PDF** – on a bill, tap **Share bill as PDF**. The Android share sheet should open with a generated PDF and **no text message**. Check the PDF preview: business name, customer, month, line items, totals and UPI ID.
   - Then open **Bill format**, switch to **Traditional ledger**, and share again. The PDF should now show the two half-month પાના (panels), તા./સવાર/સાંજ columns, total litres, paid/balance and a signature line.
   - Switch back to **Modern invoice** and confirm the PDF returns to the itemised statement.
9. **WhatsApp** – choose WhatsApp in the share sheet, then pick the contact. WhatsApp must open with the PDF attached and no prefilled message. The demo numbers above are safe test targets.
10. **UPI** – if a UPI ID is set in Settings, "Open UPI payment link" should open a UPI app with the amount pre-filled.
11. **Settings** – export data to JSON, then import it back; counts and bills must be unchanged.
12. **Language** – switch between English, Hindi and Gujarati in Settings and confirm names, months, statuses, bill text and both bill-format samples follow.

## Optional: sync with the test API
Only works while the phone is on the **same Wi-Fi** as the test host.

- API base URL (Settings screen): `http://192.168.1.8:8080` (the host’s current Wi-Fi IP; re-check with `ipconfig` if it changed)
- The host must allow inbound TCP **8080** through Windows Firewall.
- Tap **Sync**; then edit something and sync again.
- **USB alternative:** with the phone plugged into the host, run `adb reverse tcp:8080 tcp:8080` and set the API base to `http://127.0.0.1:8080`.

> This test build allows plain HTTP for local sync (`usesCleartextTraffic`). Production must use HTTPS.

## Reporting issues
Send: what you did → what you expected → what happened → screenshot. Include the phone model and Android version.

## Known limitations (Phase 1)
- No login/accounts; single vendor.
- Sync is manual (button), last-write-wins.
- Corrections after a bill is finalised appear on the **next** month’s bill.
- The bill is shared as a PDF through the Android share sheet (WhatsApp, email, Drive, etc.). The UPI payment link opens the payment app; a QR image is not embedded in the PDF yet.
