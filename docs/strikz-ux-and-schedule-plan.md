# Implementation Plan: Bilingual UI, Weekend Fixed Slots, Drag Selection, Password & Phone UX, Advance Payments, and Booking Clarity

**Status** — Draft plan awaiting user confirmation before implementation.

---

## 1. Requested Changes & Scope

1. **Sinhala + English Language Support (`EN | සිංහල`):**
   - Add bilingual English / Sinhala UI support across customer-facing pages (`/`, `/book`), booking form, calendar, checkout, authentication dialogs, notifications, and staff/admin labels where needed, with a persistent language toggle (`EN` / `සිං`).
2. **Remove Player Count (`headcount`) on Both Customer & Admin Sides:**
   - Remove the `Players` selector from `CustomerBookingPanel.tsx`, the `Player count` input from `BookingDialog.tsx` (Quick booking & player reservation), and the `Players` field from `BookingDialog.tsx` booking details.
   - Make `headcount` optional in `CreateBookingDto` (`src/bookings/bookings.dto.ts`), defaulting internally to `1` in `BookingsService.create()` (`src/bookings/bookings.service.ts`) so existing database constraints remain intact.
3. **Weekend Fixed 2-Hour Slots vs. Weekday Flexible Ranges (Min 1 Hour+) + Mouse Drag Selection:**
   - **Weekends (Saturday & Sunday in branch timezone `Asia/Colombo`):**
     - Enforce fixed 2-hour weekend blocks including evening/late-night sessions: `17:00–19:00` (`5–7 PM`), `19:00–21:00` (`7–9 PM`), `21:00–23:00` (`9–11 PM`), `23:00–01:00` (`11 PM–1 AM`), plus any daytime fixed blocks configured by staff.
     - Support rendering `23:00–01:00` overnight blocks cleanly on the Saturday/Sunday timeline (extending display grid past `24:00` to `01:00` when an overnight slot starts that day).
     - On weekends, `CustomerBookingPanel.tsx` lets players pick from the fixed weekend blocks (no splitting a fixed 2-hour block into 1 hour).
   - **Weekdays (Monday–Friday):**
     - Keep flexible `Start time` and `End time` range selection (minimum 1 hour, commonly 2+ hours).
   - **Mouse Drag Multi-Slot Selection (`CustomerCalendar.tsx`):**
     - Support press-and-drag mouse selection (`onPointerDown` → `onPointerEnter` → `onPointerUp`): clicking on an available slot (e.g. `16:00–17:00`) and dragging down to another available slot (e.g. `20:00–21:00`) before releasing selects the entire contiguous range (`16:00–21:00`) at once and syncs `Start time` and `End time` in `CustomerBookingPanel.tsx`.
     - Stop cleanly at any booked/unavailable gap; on weekends, keep fixed block selection (or select multiple contiguous 2-hour weekend blocks if dragged across consecutive available blocks).
4. **Customer Auth: Password Eye Toggle + 8-Character Minimum (Keep Hashing):**
   - Lower customer registration password minimum from `12` to **`8` characters** (`RegisterDto` in `src/auth/auth.dto.ts` and `CustomerPortal.tsx`), while keeping `scrypt` hashing (`src/auth/password.ts`) unchanged.
   - Add a show/hide password eye toggle button (`Eye` / `EyeOff`) on customer sign-in/registration password inputs (`CustomerPortal.tsx`) and staff sign-in (`LoginForm.tsx`).
5. **Confirm Booking Flow & Clear Post-Booking Payment Notification:**
   - Rename **`Pay booking`** → **`Confirm booking`** in `BookingDialog.tsx` (and **`Pay / Upload slip`** → **`Confirm booking`** on `PlayerBookingCard` in `CustomerPortal.tsx`).
   - Replace the misleading green `"Booking created."` message on unpaid holds with an explicit warning/action banner explaining that **the time slot is only tentatively held and is NOT confirmed yet until payment (or advance bank slip verification) is completed before the hold expiry time**, paired with a prominent **`Confirm booking`** CTA.
6. **Required Customer Mobile / Contact Number in Booking Flow:**
   - Normalize Sri Lankan mobile numbers (`07XXXXXXXX` ↔ `+947XXXXXXXX`, and international `+...`) in backend DTOs (`RegisterDto`, `CreateCustomerDto`, `UpdateOwnCustomerDto`) and frontend validation.
   - Require a mobile/contact number on customer registration and inside the booking confirmation form whenever `Customer.phone` is missing (for example, Google Sign-In users or existing accounts without a phone), saving it via `PATCH /api/customers/me` (or `POST /api/bookings`) before creating the reservation.
   - Make customer phone easy to enter and view in staff `Quick booking` (`Add customer` + customer dropdown/details).
7. **Advance Payment Support:**
   - Extend `PaymentSettings` (`prisma/schema.prisma` + migration) with configurable tenant advance payment rules (`advancePaymentEnabled`, `advanceType`: `PERCENT` | `FIXED`, `advanceValue`) editable by Admin in **Dashboard → Payment settings** (`web/components/PaymentSettings.tsx`).
   - Automatically set `depositRequired` on customer web bookings (`BookingsService.create`) when advance payment is enabled.
   - In `CustomerCheckout.tsx` and `CustomerPaymentsService`, allow players to choose **Pay Advance** (the configured deposit) or **Pay Full Balance** via either **Bank transfer slip upload** or **PayHere sandbox checkout**.
8. **Red Color for Booked Slots:**
   - Update booked (`paid`, and booked legend dot) styles in `web/app/customer.css`, `web/app/customer-calendar.css`, and `web/app/calendar.css` to a clear **red** theme (light red fill, red border, dark red text) so booked times immediately stand out from green (`Available`) and amber (`Call club`).
9. **Landing Page & Sport Naming (`ClubLanding.tsx` & `CustomerPortal.tsx`):**
   - Update **Cricket** → **Soft Ball Cricket** (card title, copy, and `/book` header/description).
   - Update **Futsal** → **Football / Futsal — Coming soon** (clearly badged `Coming soon` on the homepage card, and `/book?sport=futsal` showing a clean `Coming soon` message with club contact fallback).

---

## 2. File-by-File Implementation Breakdown

### Phase 1 — Backend Schema, Auth, Phone Normalization & Bookings
1. **`prisma/schema.prisma` + new migration:**
   - Add `advancePaymentEnabled` (`Boolean @default(false)`), `advanceType` (`String @default("PERCENT")`), and `advanceValue` (`Decimal @default(0) @db.Decimal(14, 4)`) to `PaymentSettings`.
2. **`src/auth/auth.dto.ts` & `src/tenants/customers.dto.ts`:**
   - Set `RegisterDto.password` to `@Length(8, 128)` (decoupling from `CreateStaffDto`'s 12-char staff minimum while keeping `scrypt` hashing in `src/auth/password.ts`).
   - Normalize local Sri Lankan mobile numbers (`07XXXXXXXX` → `+947XXXXXXXX`) via `@Transform` before regex validation in `RegisterDto`, `CreateCustomerDto`, `UpdateOwnCustomerDto`, and `UpdateCustomerDto`.
3. **`src/bookings/bookings.dto.ts` & `src/bookings/bookings.service.ts`:**
   - Make `CreateBookingDto.headcount` optional (`@IsOptional()`); default `headcount` to `1` in `BookingsService.create()` when omitted.
   - For customer web bookings (`!assisted`), require `customer.phone` to be present (or accept `contactPhone` in `CreateBookingDto` / update `Customer.phone` via `/customers/me`), and calculate `depositRequired` from `PaymentSettings` when `advancePaymentEnabled` is true.
   - Add a `weekendSlotMode` / slot schedule helper or schedule preset endpoint (in `src/lanes/` + `src/bootstrap-strikz.ts`) so weekend slots generate as fixed 2-hour blocks (`07:00–09:00` ... `17:00–19:00`, `19:00–21:00`, `21:00–23:00`, `23:00–01:00`) while weekday slots generate as 1-hour slots.
4. **`src/payments/customer-payments.dto.ts` & `src/payments/customer-payments.service.ts`:**
   - Extend `PaymentSettingsDto` and `saveSettings()` / `options()` to configure and expose `advancePaymentEnabled`, `advanceType`, and `advanceValue`.
   - Update `PayHereCheckoutDto` and `checkout()` so customers can optionally pay the configured advance (`depositRequired`) instead of only the full balance, validating server-side against `depositRequired` and `balanceDue`.

### Phase 2 — Bilingual Dictionary (`EN` / `සිංහල`) & UI Updates
1. **`web/lib/i18n.tsx` (new):**
   - Lightweight React Context + translation dictionary (`en` and `si`) with a clean `EN | සිං` switcher in the site header (`ClubLanding.tsx`, `CustomerPortal.tsx`, and optional toggle in `Workspace.tsx` / `LoginForm.tsx`), persisted in `localStorage` (`strikz-lang`).
2. **Landing Page (`web/components/club/ClubLanding.tsx` & `web/app/club.css`):**
   - Rename Cricket → **Soft Ball Cricket**.
   - Mark Futsal / Football card with a **Coming soon** pill/badge and coming-soon copy.
   - Translate hero, walkthrough, sports cards, arena details, FAQs, and footer for `EN` / `si`.
3. **Customer Calendar & Drag Selection (`web/components/club/CustomerCalendar.tsx`, `web/components/club/CustomerBookingPanel.tsx`, `web/lib/booking-range.ts`):**
   - Remove `Players` dropdown completely from `CustomerBookingPanel.tsx`.
   - Add **pointer drag multi-slot selection** (`onPointerDown`, `onPointerEnter`, `window pointerup`) on `CustomerCalendar.tsx` so dragging from e.g. `16:00–17:00` to `20:00–21:00` selects all contiguous available slots at once and syncs `Start time` / `End time`.
   - Handle **weekend fixed 2-hour slots** (`Sat`/`Sun` in `Asia/Colombo`): display fixed 2-hour slots (including `23:00–01:00` overnight rendering up to `25:00` on the timeline) and lock end-time selection on weekend fixed blocks to full slot boundaries.
   - Update booked (`paid`) slot styling in `web/app/customer.css`, `web/app/customer-calendar.css`, and `web/app/calendar.css` to **red**.
4. **Customer Auth, Mobile Number & Confirm Booking Flow (`web/components/club/CustomerPortal.tsx`, `web/components/BookingDialog.tsx`, `web/components/club/CustomerCheckout.tsx`):**
   - Add **eye show/hide toggle** (`Eye` / `EyeOff`) on password inputs and set customer registration `minLength={8}` with Sinhala/English helper text.
   - Require **Mobile / Contact Number** in registration and in the booking form if the signed-in player has no saved phone yet (persisting via `PATCH /api/customers/me`).
   - Remove `Player count` from `BookingDialog.tsx` (both create form and booking details) for both customer and admin/staff.
   - Rename **`Pay booking`** → **`Confirm booking`**, and update the post-hold notice to a clear warning banner: *"Your slot is tentatively held—complete payment or upload your bank slip before `<time>` to confirm this booking."*
   - Update `CustomerCheckout.tsx` to offer **Pay Advance (`LKR X`)** vs **Pay Full Amount (`LKR Y`)** when advance payment is configured, for both Bank Transfer slip upload and PayHere checkout.
5. **Admin Payment Settings (`web/components/PaymentSettings.tsx`):**
   - Add **Advance Payment** settings controls (Enable advance payment, Percentage vs Fixed amount, Value) alongside Bank Transfer and PayHere settings.

---

## 3. Decisions to Confirm Before Coding

Please confirm these 4 quick details so implementation matches your exact business rules:

1. **Weekend Schedule Hours (Saturday & Sunday):**
   - Alongside your listed evening/night slots (`5–7 PM`, `7–9 PM`, `9–11 PM`, `11 PM–1 AM`), what should the **daytime weekend slots** be (for example, `7–9 AM`, `9–11 AM`, `11 AM–1 PM`, `1–3 PM`, `3–5 PM`), or are weekends **only** `5–7 PM`, `7–9 PM`, `9–11 PM`, `11 PM–1 AM`?
   - Also should existing future weekend slots in the live `strikzclub-homagama` database be regenerated into these fixed 2-hour blocks (preserving any existing bookings)?
2. **Advance Payment Rule:**
   - What default advance rule do you want (e.g., **50% of booking total**, or a fixed amount like **LKR 1,000** per booking/hour), or should it just be configurable in **Dashboard → Payment settings**?
3. **Booked Slot Red Color on Staff Calendar too:**
   - Should **red** for booked/paid slots apply only to the **Customer calendar** (`/book`), or to **both** the Customer calendar and Staff calendar (`/dashboard`, currently green for paid)?
4. **Staff Password Minimum:**
   - Keep Admin/Staff password minimum at 12 characters while lowering Customer password minimum to **8 characters**, or set 8 characters for both?
