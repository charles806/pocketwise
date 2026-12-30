# PocketWise — Developer Setup Guide

This guide takes a new developer from a clean machine to all four apps running locally. Every version, command and variable below comes from the repository itself. Where the repo doesn't say, it is marked `TODO: Charles to confirm`.

---

## 1. Prerequisites

| Tool | Version | Where it comes from |
|------|---------|---------------------|
| Node.js | **>= 22.13.0** | `package.json` → `engines.node` (CI uses Node 22). Ignore the "Node 20+" line in the old README — the root `package.json` is authoritative. |
| npm | **11.7.0** | `package.json` → `packageManager` (`npm@11.7.0`). The repo uses npm workspaces, not yarn/pnpm. |
| Git | any recent version | To clone the repo. |
| EAS CLI | **>= 16.0.0** (only needed for mobile dev builds) | `apps/mobile/eas.json` → `cli.version`. Install with `npm install -g eas-cli`. |
| Expo CLI | not installed globally | Use `npx expo ...` from `apps/mobile`. It ships with the `expo` dependency. |

There is **no `.nvmrc` or `.node-version`** file in the repo — use `package.json` `engines.node` and `packageManager` above.

For mobile device testing you also need either an Android emulator (Android Studio) or an iOS simulator (Xcode, macOS only), or a physical device with an EAS development build installed. See Section 6.

---

## 2. Cloning and Installing

1. Clone the repository:

   ```bash
   git clone https://github.com/charles806/pocketwise.git
   cd pocketwise
   ```

2. Install all dependencies from the **repository root**:

   ```bash
   npm install
   ```

   This is a Turborepo monorepo with npm workspaces (`apps/*` and `packages/*`). One root install covers `apps/api`, `apps/web`, `apps/mobile`, `apps/analytics` and the shared `packages/*` (`@repo/ui`, `@repo/tailwind-config`, `@repo/typescript-config`, `@repo/eslint-config`).

   CI runs `npm ci` (clean install from `package-lock.json`); use `npm install` locally unless you want an exact lockfile install.

3. `apps/mobile` is a workspace (`"workspaces": ["apps/*", "packages/*"]`), so **no separate install step is required** — the root `npm install` installs its dependencies too. If mobile dependencies ever look stale, run `npm install` from the root again rather than inside `apps/mobile`.

   Note: the repo's `.npmrc` sets `prefer-offline=true`, `maxsockets=1`, `fetch-retries=3`, so installs may be slow but reliable.

---

## 3. Environment Variables

All `.env*` files are gitignored (root `.gitignore` has `.env*`). Only `apps/mobile/.env.example` is committed; `apps/api` and `apps/web` have **no committed `.env.example`** — request the variables below from Charles or Sofiri and create the files locally.

**Legend:** 🔒 = secret, request from Charles or Sofiri · ✅ = safe local default you can set yourself.

### 3.1 `apps/api` — create `apps/api/.env`

Loaded by `dotenv` and by `prisma.config.ts` (`import "dotenv/config"`).

| Variable | Purpose | Type |
|----------|---------|------|
| `NODE_ENV` | Runtime mode (`development` locally) | ✅ |
| `PORT` | API port; default **1000** | ✅ (`1000`) |
| `DATABASE_URL` | Neon Postgres pooled connection string (runtime queries) | 🔒 |
| `DIRECT_URL` | Neon direct (non-pooled) connection string — used by Prisma for migrations (`prisma.config.ts`) | 🔒 |
| `FRONTEND_URL` | CORS origin for the web app (`http://localhost:3000`) | ✅ |
| `MOBILE_URL` | CORS origin for the mobile app (`http://localhost:8081`) | ✅ |
| `ADMIN_APP_URL` | CORS origins for the analytics/admin app (`http://localhost:3001`) | ✅ |
| `APP_BASE_URL` | Public API base URL used in links and QStash job callbacks (`http://localhost:1000`) | ✅ locally |
| `ANALYTICS_URL` | URL of the analytics app (`http://localhost:3001`) | ✅ |
| `JWT_ACCESS_SECRET` | Signs access tokens | 🔒 |
| `JWT_REFRESH_SECRET` | Signs refresh tokens | 🔒 |
| `ADMIN_JWT_SECRET` | Signs admin-panel tokens | 🔒 |
| `ANALYTICS_JWT_SECRET` | Signs analytics-dashboard tokens | 🔒 |
| `RESEND_API_KEY` | Resend transactional email API key | 🔒 |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL (rate limiting / cache) | 🔒 |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token | 🔒 |
| `ANCHOR_API_KEY` | Anchor BaaS API key (use the sandbox key locally) | 🔒 |
| `ANCHOR_BASE_URL` | Anchor API base URL (`https://api.sandbox.getanchor.co` locally) | ✅ (sandbox URL) |
| `ANCHOR_WEBHOOK_SECRET` | Anchor webhook signature secret | 🔒 |
| `ANCHOR_REWARDS_SOURCE_ACCOUNT_ID` | Anchor account ID used as the rewards source | 🔒 |
| `KEEP_ALIVE_SECRET` | Auth secret for the internal cron/keep-alive endpoint | 🔒 |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Firebase Admin SDK service account JSON (single line) — push notifications | 🔒 |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name — profile images | 🔒 |
| `CLOUDINARY_API_KEY` | Cloudinary API key | 🔒 |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | 🔒 |
| `BULKSMS_API_TOKEN` | BulkSMS Nigeria API token (SMS / OTP) | 🔒 |
| `BULKSMS_SENDER_ID` | SMS sender ID (`POCKETWISE`) | 🔒 |
| `BULKSMS_BASE_URL` | BulkSMS API base URL (`https://www.bulksmsnigeria.com/api/v2`) | ✅ |
| `SMTP_HOST` | SMTP server host (e.g. `smtp.zoho.com`) | 🔒 |
| `SMTP_PORT` | SMTP port (`587`) | ✅ |
| `SMTP_SECURE` | TLS flag (`false` for port 587) | ✅ |
| `SMTP_USER` | SMTP username / sender address | 🔒 |
| `SMTP_PASS` | SMTP password | 🔒 |
| `SMTP_RATE_LIMIT_TOKENS` | Email rate-limit bucket size (`10`) | ✅ |
| `SMTP_RATE_LIMIT_INTERVAL` | Email rate-limit interval in ms (`1000`) | ✅ |
| `QSTASH_URL` | QStash region endpoint (e.g. `https://qstash-eu-central-1.upstash.io`) | 🔒 (region-specific token) |
| `QSTASH_TOKEN` | QStash client token | 🔒 |
| `QSTASH_CURRENT_SIGNING_KEY` | QStash webhook signing key (current) | 🔒 |
| `QSTASH_NEXT_SIGNING_KEY` | QStash webhook signing key (next) | 🔒 |
| `SENTRY_DSN` | Sentry error monitoring DSN | 🔒 |
| `WORKER_URL` | URL of the analytics-snapshot job runner used by internal dispatch | 🔒 / `TODO: Charles to confirm` for local value |

Note: `VERCEL_OIDC_TOKEN` appears in a local `.env.local` — it is a per-machine Vercel token and not required for local development.

### 3.2 `apps/web` — create `apps/web/.env` (or `.env.local`)

| Variable | Purpose | Type |
|----------|---------|------|
| `NEXT_PUBLIC_API_URL` | API base URL used by the app code (`http://localhost:1000`) | ✅ |
| `NEXT_PUBLIC_FIREBASE_apiKey` | Firebase web client config (push notifications) | ✅ (public client value; see CI) |
| `NEXT_PUBLIC_FIREBASE_authDomain` | Firebase web client config | ✅ |
| `NEXT_PUBLIC_FIREBASE_projectId` | Firebase web client config (`pocketwise-75096`) | ✅ |
| `NEXT_PUBLIC_FIREBASE_storageBucket` | Firebase web client config | ✅ |
| `NEXT_PUBLIC_FIREBASE_messagingSenderId` | Firebase web client config | ✅ |
| `NEXT_PUBLIC_FIREBASE_appId` | Firebase web client config | ✅ |
| `NEXT_PUBLIC_FIREBASE_measurementId` | Firebase analytics measurement ID | ✅ |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | Firebase web push VAPID key | ✅ (public client value; see CI) |
| `NEXT_PUBLIC_SENTRY_DSN` | Frontend Sentry DSN (optional locally) | 🔒 |
| `SENTRY_AUTH_TOKEN` | Sentry build-plugin token for source-map upload (build only, optional locally) | 🔒 |

The Firebase `NEXT_PUBLIC_*` web values are committed in `.github/workflows/ci.yml` and are public client values, so you can copy them from there. `TODO: Charles to confirm` whether `NEXT_PUBLIC_BACKEND_URL` (set in CI and `turbo.json`) is still needed — the web app code currently reads `NEXT_PUBLIC_API_URL`.

### 3.3 `apps/mobile` — copy `apps/mobile/.env.example` to `apps/mobile/.env`

```bash
cp apps/mobile/.env.example apps/mobile/.env
```

| Variable | Purpose | Type |
|----------|---------|------|
| `EXPO_PUBLIC_API_URL` | API base URL (`http://localhost:1000`) | ✅ |
| `EXPO_PUBLIC_API_HOST` | Your computer's LAN IP; overrides the hostname in `EXPO_PUBLIC_API_URL` (needed on a physical device via Expo Go). Commented out by default | ✅ (your own LAN IP) |

Firebase config files (`google-services.json`, `GoogleService-Info.plist`) are **not** env vars; they are gitignored and only needed for device builds — see Section 6.

### 3.4 `apps/analytics` — create `apps/analytics/.env.local`

| Variable | Purpose | Type |
|----------|---------|------|
| `NEXT_PUBLIC_BACKEND_URL` | API base URL used by the analytics dashboard (`http://localhost:1000`) | ✅ |

---

## 4. Database Setup

PocketWise uses **Neon (Postgres)** with separate branches for development, staging and production. **Do not create your own Neon branch.** Ask Charles for the connection string for the shared dev branch and put it in `apps/api/.env` as both:

- `DATABASE_URL` — the pooled connection string (used at runtime by the app).
- `DIRECT_URL` — the direct, non-pooled connection string (used by Prisma migrations via `apps/api/prisma.config.ts`). The project switched to `DIRECT_URL` so `prisma migrate` / `prisma db pull` bypass the pooler.

Run all Prisma commands from `apps/api`:

```bash
cd apps/api

# Apply existing migrations to the dev database
npx prisma migrate deploy

# Generate the Prisma client (also done by `npm run build`)
npx prisma generate
```

**Convention:** the project applies migrations with `prisma migrate deploy` only (`docs/LAUNCH_AUDIT.md` OPS-02). No seed scripts run at startup.

- Why `migrate deploy` and not `migrate dev`: the repo documents that migrations are applied via `migrate deploy` only, and that `DIRECT_URL` exists to bypass Neon's pooler for migration commands. The repo does **not** document a shadow-database issue. `TODO: Charles to confirm` whether `migrate dev` is avoided because of a shadow-database limitation on the Neon dev branch.

The Prisma schema lives at `apps/api/prisma/schema.prisma`; migrations are in `apps/api/prisma/migrations/`.

---

## 5. Running Each App Locally

Each app has its own `dev` script. Run them in separate terminals.

| App | Command | Default URL / port |
|-----|---------|--------------------|
| **API** | `cd apps/api && npm run dev` (nodemon + tsx, watches `src/`) | http://localhost:1000 (`PORT=1000`) |
| **Web** | `cd apps/web && npm run dev` (`next dev --port 3000`) | http://localhost:3000 |
| **Analytics** | `cd apps/analytics && npm run dev` (`next dev --port 3001`) | http://localhost:3001 |
| **Mobile** | `cd apps/mobile && npm run dev` (`expo start`) | Metro bundler on http://localhost:8081 |

From the repo root, `npm run dev` runs `turbo run dev`, which starts every workspace's `dev` task (API, web, analytics and mobile) at once. For day-to-day work, starting only the apps you need is usually simpler.

Useful root scripts:

- `npm run lint` — `turbo run lint` (currently advisory in CI; web has warnings, mobile has errors in committed code).
- `npm run check-types` — `turbo run check-types` (the hard CI gate, with `build`).
- `npm run build` — `turbo run build --filter=web`.
- `npm run admin:create` — creates an admin user via `apps/api` (`tsx prisma/create-admin.ts`).

---

## 6. Mobile-Specific Setup

1. **Expo Go vs development build.** Use a **development build**, not Expo Go, for real testing. Firebase native modules (`@react-native-firebase/app`, `@react-native-firebase/messaging`) do not work in Expo Go. `apps/mobile/docs/onboarding-e2e-checklist.md` states: "Run against the local dev backend on a **development build** (Firebase native modules don't work in Expo Go)."

2. **Firebase files for device builds.** Download from Firebase Console → Project Settings → Your apps (project `pocketwise-75096`) and place them in `apps/mobile/`:

   - Android: `apps/mobile/google-services.json`
   - iOS: `apps/mobile/GoogleService-Info.plist`

   Both are gitignored and are **not** required for Expo Go development.

3. **Build a dev client with EAS** (EAS CLI >= 16.0.0):

   ```bash
   cd apps/mobile
   eas build --platform android --profile development
   eas build --platform ios --profile development
   ```

   The `development` profile in `eas.json` sets `developmentClient: true`, internal distribution, and `EXPO_PUBLIC_API_URL=http://localhost:1000`.

4. **Pointing the app at your local API.** `apps/mobile/src/services/api.ts` resolves the API URL like this:

   - Reads `EXPO_PUBLIC_API_URL` (throws if unset — check `.env` and restart Metro with `--clear`).
   - If `EXPO_PUBLIC_API_HOST` is set, replaces the hostname of `EXPO_PUBLIC_API_URL` with it. Use this for a **physical device**: set it to your computer's LAN IP (e.g. `192.168.x.x`).
   - On **Android emulator**, `localhost` in `EXPO_PUBLIC_API_URL` is automatically rewritten to `10.0.2.2`.
   - Alternative: hard-code `EXPO_PUBLIC_API_URL=http://192.168.x.x:1000` directly.

   Example `apps/mobile/.env` for a physical device:

   ```bash
   EXPO_PUBLIC_API_URL=http://localhost:1000
   EXPO_PUBLIC_API_HOST=192.168.1.100   # your machine's LAN IP
   ```

   After changing `.env`, restart Metro with `--clear` (e.g. `npx expo start --clear`) — env vars are baked in at bundle time.

5. **Backend must be running** on `http://localhost:1000` (see Section 5), and `FRONTEND_URL` / `MOBILE_URL` in `apps/api/.env` should match the origins you use.

6. **Gotcha:** the repo's `apps/mobile/.gitignore` currently has `# .env` commented out, so `apps/mobile/.env` is **not** ignored by that file — avoid committing it if your local copy contains personal values. (Root `.gitignore` ignores `.env*`, which may still cover it; `TODO: Charles to confirm` the intended rule.)

7. **Resetting state** between manual test runs: uninstall the app (or clear app data). The onboarding E2E checklist in `apps/mobile/docs/onboarding-e2e-checklist.md` is the reference for manual QA.

---

## 7. Git Workflow

1. Start from the latest `staging` branch:

   ```bash
   git checkout staging
   git pull
   ```

2. Create a personal branch named `yourname/feature-description`, e.g. `franklin/p2p-transfer-ui`:

   ```bash
   git checkout -b yourname/feature-description
   ```

3. Make your changes and commit them:

   ```bash
   git add .
   git commit -m "Describe the change"
   ```

4. Push the branch:

   ```bash
   git push -u origin yourname/feature-description
   ```

5. Open a **pull request targeting `staging`** — not `main`.

6. Request review from **Charles (`@charles806`) or Alex (`@signal1102`, CTO)**. These are the repo's CODEOWNERS.

7. Once approved and merged to `staging`, the change is tested there before being merged to `main` for production.

8. CI runs on every pull request (`.github/workflows/ci.yml`): `npm ci`, then `npm run check-types` and `npm run build` are the blocking gates; `npm run lint` is currently advisory (non-blocking). Make sure typecheck and build pass before requesting review.

**AI-assisted code is welcome**, but it must include **real tests**. Do not submit AI-generated changes without tests that exercise the new behaviour.

---

## 8. Where to Get Help

- **Team Slack** — coming soon.
- For now, contact **Charles** or **Alex (CTO)** directly for:
  - repository access,
  - missing secrets / environment variables,
  - Neon dev branch connection strings,
  - Firebase files (`google-services.json`, `GoogleService-Info.plist`),
  - any environment or setup problems.

---

### Known TODOs for Charles

- `apps/api` and `apps/web` have no committed `.env.example`; confirm whether to add them.
- Confirm whether `NEXT_PUBLIC_BACKEND_URL` is still needed by `apps/web` (code uses `NEXT_PUBLIC_API_URL`).
- Confirm whether `migrate dev` is avoided due to a Neon shadow-database limitation (not documented in the repo).
- Confirm the local value/need for `WORKER_URL`.
- Confirm intended gitignore rule for `apps/mobile/.env`.
