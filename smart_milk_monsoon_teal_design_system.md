---
name: "Smart Milk — Monsoon Teal & Mist"
description: "Calm, high-contrast mobile design system for Indian milk delivery vendors, pairing cool mist surfaces with deep peacock-teal actions and tabular numerals."
---

## Overview

Smart Milk replaces a milk vendor's paper notebook with a calm, practical, thumb-friendly mobile ledger built for 4–6 AM rounds on entry-level Android phones. Inspired by **Monsoon Teal & Mist** (Theme 6), the interface pairs cool, glare-free mist surfaces with crisp white cards, deep peacock-teal primary actions, and high-contrast tabular numerals so vendors can mark 100 deliveries in under five minutes.

The design language is **Modern Utility**: flat 1px-bordered surfaces, generous 48dp+ touch targets, and status indicators that always pair colour with an icon and a text label.

## Colors

The palette is anchored in deep peacock teal (`#0F5C6E` / `#004352`) for primary actions, active navigation, and key confirmations, set against a cool-gray mist canvas (`#F8F9FB` / `#F2F4F5`) and pure white cards (`#FFFFFF`). Semantic status colours (Delivered, Skipped, Paused, Extra, Error) are paired with icons and text labels so state is never communicated by colour alone.

- **Primary (`primary` / `primary-container`):** Deep peacock teal for primary CTAs ("Mark rest delivered"), active tabs, and the floating action button.
- **Surfaces (`surface`, `surface-container-lowest`, `surface-container-low`):** Cool mist canvas with pure white cards and subtle 1px borders (`outline-variant`) instead of heavy shadows.
- **Status roles (`delivered`, `skipped`, `paused`, `extra`, `error`):** High-contrast semantic hues with matching soft container tints for status pills and delivery rows.

```yaml
colors:
  delivered: "#1F7A5C"
  on-delivered: "#FFFFFF"
  delivered-container: "#DDF2EA"
  on-delivered-container: "#124A37"
  skipped: "#9A6B1F"
  on-skipped: "#FFFFFF"
  skipped-container: "#FDF3E1"
  on-skipped-container: "#5E4010"
  paused: "#5B6C8F"
  on-paused: "#FFFFFF"
  paused-container: "#EBF0F7"
  on-paused-container: "#34425E"
  extra: "#7A3FB0"
  on-extra: "#FFFFFF"
  extra-container: "#F3EBF9"
  on-extra-container: "#4C2373"
  light:
    primary: "#004352"
    on-primary: "#FFFFFF"
    primary-container: "#0F5C6E"
    on-primary-container: "#FFFFFF"
    secondary: "#4B626A"
    on-secondary: "#FFFFFF"
    secondary-container: "#CEE7F0"
    on-secondary-container: "#1D343B"
    tertiary: "#5C3305"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#78491B"
    on-tertiary-container: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F2F5F7"
    on-background: "#191C1D"
    surface: "#F2F5F7"
    surface-dim: "#D8DADC"
    surface-bright: "#F8F9FB"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F8F9FB"
    surface-container: "#ECEEEF"
    surface-container-high: "#E7E8EA"
    surface-container-highest: "#E1E3E4"
    on-surface: "#191C1D"
    surface-variant: "#DBE4E8"
    on-surface-variant: "#40484B"
    outline: "#70787C"
    outline-variant: "#D5DDE1"
    inverse-surface: "#2E3132"
    inverse-on-surface: "#EFF1F2"
    inverse-primary: "#90D0E5"
  dark:
    primary: "#90D0E5"
    on-primary: "#003642"
    primary-container: "#0F5C6E"
    on-primary-container: "#FFFFFF"
    secondary: "#B2CAD3"
    on-secondary: "#1D343B"
    secondary-container: "#364C54"
    on-secondary-container: "#DCEEF5"
    tertiary: "#FAB981"
    on-tertiary: "#4C2700"
    tertiary-container: "#78491B"
    on-tertiary-container: "#FFFFFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111415"
    on-background: "#E1E3E4"
    surface: "#111415"
    surface-dim: "#111415"
    surface-bright: "#363A3B"
    surface-container-lowest: "#0B0F10"
    surface-container-low: "#191C1D"
    surface-container: "#1D2021"
    surface-container-high: "#272A2C"
    surface-container-highest: "#323536"
    on-surface: "#E1E3E4"
    surface-variant: "#40484B"
    on-surface-variant: "#BFC8CC"
    outline: "#899296"
    outline-variant: "#363B3E"
    inverse-surface: "#E1E3E4"
    inverse-on-surface: "#2E3132"
    inverse-primary: "#206679"
```

## Typography

**Inter** is used for Latin text, screen titles, and tabular numerals (`tabular-nums`), paired with **Noto Sans** (and Noto Sans Gujarati / Devanagari in production) for crisp legibility on small mobile screens. Numbers—litres, counts, and rupee amounts—are the hero and use tabular figures so columns align cleanly.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  numeric-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
    fontFeature: "'tnum' 1"
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  body-strong:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
```

## Layout & Spacing

Mobile-first **Fluid Grid** built for a `390px` viewport with `16px` horizontal page margins and a strict `4px` base unit (`8px`, `12px`, `16px`, `24px`, `32px`). All interactive targets—including delivery status buttons and bottom tab items—respect a minimum `44px–48px` touch target.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
```

## Elevation & Depth

Surfaces are **flat by default** using **Low-contrast outlines** (`1px solid` `outline-variant`) on white cards (`surface-container-lowest`) over the cool mist canvas (`surface`). Soft ambient elevation is reserved strictly for floating elements: the bottom tab bar, the floating action button (`AddFab`), bottom sheets, and undo snackbars.

## Shapes

Friendly, practical rounded corners: `12px` (`md`) for cards and delivery rows, `8px` (`sm`) for segmented status buttons, `16px` (`lg`) for summary cards and bottom sheets, and `9999px` (`full`) for status pills, filter chips, and the circular FAB.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is immediate and purposeful—no decorative loops. Delivery row state changes transition in `150ms` so the vendor gets instant confirmation without slowing down their morning round. Bottom sheets and snackbars enter with an ease-out curve.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, plain-spoken, practical—like a trusted local ledger. Never use corporate fintech jargon.
- **Capitalisation:** Sentence case for all labels, buttons, and headings ("Mark rest delivered", "Pending", "All deliveries recorded for today.").
- **Button labels:** Action-oriented verb phrases ("Mark rest delivered", "Save payment", "Add customer").
- **Numbers & units:** Always use tabular numerals with a space before `L` (`1.5 L`, `91.5 L`) and `₹` with Indian digit grouping (`₹1,275.00`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

Open `components/index.html` for a linked gallery of every sheet. Each sheet is
self-contained and shares tokens via `components/tailwind.config.js`; the theme
toggle in `components/sticker.js` switches light and dark across all sheets.

- **Button** → `@components/button.html` — `button-primary`, `button-secondary`, `button-text`, `button-destructive`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`, `tab-bar`
- **Status chip** → `@components/status-chip.html` — `status-chip`, `status-chip-bill`, `status-chip-sync`
- **Delivery row** → `@components/delivery-row.html` — delivered, skipped, paused, not recorded, extra
- **Quantity stepper** → `@components/quantity-stepper.html` — `quantity-stepper`, `quantity-quick-chips`
- **Customer card** → `@components/customer-card.html` — active, paid, archived, needs setup
- **Month calendar** → `@components/month-calendar.html` — grid, status markers, legend
- **Bill summary** → `@components/bill-summary.html` — standard and mid-month rate change
- **Form field** → `@components/form-field.html` — default, focused, numeric, error, textarea
- **Bottom sheet** → `@components/bottom-sheet.html` — `action-sheet`, `quantity-sheet`
- **Floating action button** → `@components/fab.html` — `fab`, `fab-extended`, in context
- **Sync pill** → `@components/sync-pill.html` — synced, syncing, offline, attention, error
- **Snackbar** → `@components/snackbar.html` — undo, offline saved, error retry
- **Empty state** → `@components/empty-state.html` — no customers, all done, no bills
