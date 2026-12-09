# Onboarding E2E Checklist

Manual QA run for the auth/onboarding → backend integration. Run against the local
dev backend on a **development build** (Firebase native modules don't work in Expo Go).

## Pre-requisites

- [ ] Backend running: `npm run dev` in `apps/api` (defaults to `http://localhost:1000`)
- [ ] `apps/mobile/.env` has `EXPO_PUBLIC_API_URL=http://localhost:1000`
  (Android emulator resolves `localhost` → `10.0.2.2` automatically in `api.ts`)
- [ ] EAS dev build installed on device/emulator
  - `eas build --platform android --profile development`
  - `eas build --platform ios --profile development`
- [ ] `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) present in `apps/mobile/`
- [ ] Firebase apps registered in the `pocketwise-75096` project
- [ ] To wipe state between test runs: uninstall the app (or clear app data)

---

## 1. Fresh install → Signup

- [ ] Uninstall app, reinstall dev build, launch
- [ ] App opens to the Login screen (no session)
- [ ] Tap "Create one" → two-step signup flow renders
- [ ] Step 1: invalid email shows inline error; weak password shows strength bars and blocks Continue
- [ ] Step 2: submit without terms → toast "Please accept the terms"
- [ ] Non-11-digit phone blocks submission
- [ ] Valid form → taps "Create Account" once, button disabled immediately
  - [ ] Button shows "Please wait 30s" countdown after submit
- [ ] Success → toast "Account created!" → lands in onboarding, **Step 1 of 3 (Set Your Transfer PIN)**

### Signup failure + cooldown
- [ ] Repeat signup with an email that already exists → ErrorModal "Signup failed"
- [ ] During the 30s cooldown, "Try Again" **immediately resubmits** (bypasses cooldown, no silent no-op)
- [ ] Network error path: kill backend, sign up → ErrorModal with connection message, "Try Again" recovers once backend is back

---

## 2. Onboarding — PIN (Step 1 of 3)

- [ ] "Set Your Transfer PIN" shows; 4-digit PIN input
- [ ] Weak PIN (e.g. `1234`, `0000`, `1111`) → inline error "PIN too simple", fields cleared
- [ ] Mismatched confirm PIN → "PINs do not match"
- [ ] Letters not accepted (number-pad only)
- [ ] Valid PIN + confirm → "Set PIN →" saves to backend, advances to **Step 2 of 3**
- [ ] Force-kill the app mid-PIN, relaunch → resumes at Step 1 (SecureStore `pocketwise_onboarding_step`)

## 3. Onboarding — Goal (Step 2 of 3)

- [ ] "What's your #1 money goal?" renders 4 options
- [ ] Continue disabled until a goal is selected
- [ ] Select a goal → "Set My Goal →" calls `PATCH /auth/goal` → advances to **Step 3 of 3**
- [ ] Kill app on this step, relaunch → resumes at Step 2

## 4. Onboarding — Address (Step 3 of 3)

- [ ] "Where do you live?" renders; Continue disabled until street, city, state present
- [ ] State picker opens from bottom sheet; selecting a state fills the field
- [ ] Valid address → "Finish Setup →" → toast-free success → lands in **Wallet**
- [ ] Backend verification: `GET /auth/me` now returns `onboardingComplete: true`
- [ ] Kill app, relaunch → goes **straight to Wallet** (no onboarding)

---

## 5. Wallet after onboarding

- [ ] Header greeting + first name + 👋 render
- [ ] Balance card shows total balance (0 for new account is fine)
- [ ] WalletCards render the 4 wallets with split percentages
- [ ] RecentTransactions section renders (empty state ok)
- [ ] On a phone, tap Home, History, and Goals in order. Only the active tab’s icon and label turn indigo, and the bar clears the home indicator.
- [ ] Open Notifications from the header bell and Profile from the gear. Neither appears as a bottom tab. Return using Home, History, or Goals.
- [ ] At widths of 768 or more, switch between the same destinations in the header; no bottom bar appears.

## 6. FCM token registration

- [ ] Notification permission prompt appears (first launch)
- [ ] Backend check: `user.fcmToken` set after launch (check in DB or API logs)
- [ ] Trigger a foreground push → in-app toast shows title + body
- [ ] Killing + relaunching the app does **not** re-POST the token (once per session only)

---

## 7. Logout → Reopen

- [ ] Header gear → Profile → Log out
- [ ] `POST /auth/logout` fires **before** local state is cleared (network tab / server logs), then local tokens/pin state cleared
- [ ] Lands on Login screen
- [ ] Relaunch → still Login (session truly gone)

## 8. Login and onboarding resume (partially-set-up account)

- [ ] With backend: create a user via signup but stop mid-onboarding (e.g. after PIN)
- [ ] Sign out / kill app, reopen, log back in with the same credentials
- [ ] App routes to onboarding at the **correct remaining step** (not step 1)
- [ ] Completing the flow lands in Wallet with existing PIN intact (no "re-set PIN" prompt)

---

## Notes

- `onboardingComplete` is set server-side by `PATCH /auth/goal`; the app's own step
  persistence (`pocketwise_onboarding_step` in SecureStore) keeps the flow linear and
  resumable across restarts.
- The three legacy wallet modals (`PinSetupModal`, `GoalModal`, `AddressModal`) are gone;
  PIN/goal/address are now exclusively handled inline during onboarding.
