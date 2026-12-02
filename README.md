# Smart Product Authentication Platform

A mobile-first, accessible product verification platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **libSQL** (`@libsql/client`). Consumers and retailers verify medicines and branded goods by scanning signed QR codes or entering serial/batch numbers, while manufacturers manage products, batches, unit serials, printable QR label sheets, and suspicious-product reports.

---

## Environment Variables

Copy `.env.example` to `.env.local` (or generate `.env.local` automatically with `npm run env:generate`):

| Variable | Description | Local Default / Example |
| --- | --- | --- |
| `QR_SIGNING_SECRET` | Secret key used for HMAC-SHA256 QR signatures and admin session cookies | Random 64-char hex (`npm run env:generate`) |
| `ADMIN_PASSWORD` | Password required to sign in at `/admin` | Random string (`npm run env:generate`) |
| `BASE_URL` | Public origin embedded in generated QR payload URLs (no trailing slash) | `http://localhost:3000` |
| `DATABASE_URL` | libSQL connection URL (`file:local.db` for local SQLite, `libsql://...` for Turso) | `file:local.db` |
| `DATABASE_AUTH_TOKEN` | Optional auth token for hosted Turso (leave empty/unset for local `file:local.db`) | `replace-with-turso-auth-token` |
| `SCAN_THRESHOLD` | Max authentic scans before flagging `REPEATED_SCANS` | `3` |

> Never commit `.env.local` or share real secrets.

---

## Local Development

### 1. Install dependencies
```bash
npm install
```

### 2. Generate `.env.local`
```bash
npm run env:generate
```
This creates `.env.local` with fresh random `QR_SIGNING_SECRET` and `ADMIN_PASSWORD`, plus `BASE_URL=http://localhost:3000`, `DATABASE_URL=file:local.db`, and `SCAN_THRESHOLD=3`.

### 3. Seed the local database
```bash
npm run seed
```
This creates tables if needed, resets demo data to a clean state (`1` manufacturer, `4` products, `4` batches, `80` units), and writes `demo-qrs.md` with five test URLs.

### 4. Run the app
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Useful scripts
- `npm run test` — run the Vitest suite (`vitest run`)
- `npm run lint` — run TypeScript type checking (`tsc --noEmit`)
- `npm run build` — build the production app (`next build --webpack`)
- `npm run start` — run the production build locally

---

## Free Hosting on Vercel + Turso (Hosted libSQL)

### Step 1: Create a free Turso database
1. Sign up / log in with the Turso CLI:
   ```bash
   turso auth signup
   ```
2. Create a database:
   ```bash
   turso db create smart-product-auth
   ```
3. Retrieve the database URL (`DATABASE_URL`):
   ```bash
   turso db show smart-product-auth --url
   ```
4. Create an auth token (`DATABASE_AUTH_TOKEN`):
   ```bash
   turso db tokens create smart-product-auth
   ```

### Step 2: Deploy to Vercel and set environment variables
1. Push this repository to GitHub (`.env.local` and `local.db` are gitignored).
2. Import the repository into [Vercel](https://vercel.com) (Hobby free plan).
3. In **Project Settings -> Environment Variables**, add:
   - `QR_SIGNING_SECRET` — generate a strong random secret (for example: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `ADMIN_PASSWORD` — choose a strong admin password for `/admin`
   - `BASE_URL` — your deployed HTTPS origin, e.g. `https://your-app.vercel.app` (no trailing slash)
   - `DATABASE_URL` — the `libsql://...` URL from Turso
   - `DATABASE_AUTH_TOKEN` — the Turso auth token
   - `SCAN_THRESHOLD` — `3`
4. Trigger a deploy so Vercel builds with those environment variables.

> **Important for mobile camera scanning:** Mobile browsers block live camera access (`getUserMedia`) on non-HTTPS origins (except `localhost`). Always test `/scan` with a phone camera on your deployed `https://...` Vercel URL rather than a local LAN `http://` address.

---

## Seeding the Hosted Turso Database

Run `npm run seed` from your machine with environment variables pointing to your Turso database and **the exact same `QR_SIGNING_SECRET` and `BASE_URL` configured on Vercel** so the generated URLs in `demo-qrs.md` and `/admin/batches/[id]/labels` verify cleanly against production.

> Note: `npm run seed` clears and re-inserts the demo tables (`scans`, `reports`, `units`, `batches`, `products`, `manufacturers`), so only run it to initialize or reset demo data.

### PowerShell
```powershell
$env:QR_SIGNING_SECRET="your-vercel-qr-signing-secret"
$env:BASE_URL="https://your-app.vercel.app"
$env:DATABASE_URL="libsql://your-db-name.turso.io"
$env:DATABASE_AUTH_TOKEN="your-turso-auth-token"
$env:SCAN_THRESHOLD="3"
npm run seed
```

### macOS / Linux (bash/zsh)
```bash
QR_SIGNING_SECRET="your-vercel-qr-signing-secret" \
BASE_URL="https://your-app.vercel.app" \
DATABASE_URL="libsql://your-db-name.turso.io" \
DATABASE_AUTH_TOKEN="your-turso-auth-token" \
SCAN_THRESHOLD="3" \
npm run seed
```

---

## 2-Minute Demo Script (Using `demo-qrs.md`)

After running `npm run seed`, open `demo-qrs.md`. It contains five ready-to-test URLs matching your `BASE_URL` and `QR_SIGNING_SECRET`:

1. **0:00 – 0:25 | Authentic first scan (`Verified` / `RECORD_MATCH`)**
   - Open URL #1 (**Valid URL**) from `demo-qrs.md` (or print/display its QR from `/admin` -> **Open label sheet** and scan it with a phone on the deployed HTTPS `/scan` page).
   - Point out the green **Verified** banner (`Details match manufacturer records`), plain-English reason, manufacturer/batch/expiry/origin details, scan count (`1`), and the note that record verification does not claim medical efficacy.

2. **0:25 – 0:50 | Over-threshold cloned label (`Suspicious` / `REPEATED_SCANS`)**
   - Open URL #2 (**Scanned Past Threshold URL**, pre-seeded at `SCAN_THRESHOLD` scans).
   - Show the red **Suspicious** banner warning that the serial has been scanned more times than expected, plus immediate **Report this product**, **Email manufacturer**, **Call manufacturer**, and licensed-pharmacy guidance.

3. **0:50 – 1:10 | Forged / altered QR code (`Suspicious` / `SIGNATURE_INVALID`)**
   - Open URL #3 (**Tampered-Signature URL**).
   - Show that HMAC-SHA256 verification fails immediately (`Suspicious` / `SIGNATURE_INVALID`) without revealing authentic product details.

4. **1:10 – 1:30 | Expired batch (`Suspicious` / `EXPIRED`)**
   - Open URL #4 (**Expired-Batch URL**, batch `CRD-2024-09`).
   - Show the **Suspicious** alert explaining that the batch has passed its expiration date.

5. **1:30 – 2:00 | Unknown serial (`Unverified` / `SERIAL_NOT_FOUND`) + Retailer / Admin wrap-up**
   - Open URL #5 (**Unknown-Serial URL**).
   - Highlight the amber **Unverified** state, which clearly explains it is **not** proof of a fake product and offers **Enter details manually** (`/check`) and **Report this product** (`/report`).
   - Optionally open `/retailer` to show a read-only bulk check (without incrementing scan counts) or `/admin` to view the reports queue and printable QR label sheet (`/admin/batches/[id]/labels`).
