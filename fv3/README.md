# ForgeVault v3 — three connected systems, one database

```
 ┌────────────────┐    ┌──────────────────┐    ┌───────────────────┐
 │  SHOP  :3000   │    │  SELLER  :3001   │    │   ADMIN  :3002    │
 │ buyers only    │    │ creators only    │    │ you only          │
 │ browse + buy   │    │ store, launch,   │    │ approves sellers  │
 │ download       │    │ wallet, payouts  │    │ & products, money │
 └───────┬────────┘    └────────┬─────────┘    └─────────┬─────────┘
         └──────────────┬───────┴────────────────────────┘
                 ONE PostgreSQL database  +  one files folder
                 (shared code: packages/core)
```

| Site | Who signs in | What it does |
|---|---|---|
| **Shop** | buyers | browse, cart, pay, download, reviews, public creator store pages (`/creator/<name>`). Only products you approved appear. |
| **Seller** | creators | apply → wait for approval → **My store** dashboard (profile, launch products, upload ZIP, sales) → wallet & payouts |
| **Admin** | admin(s) | sellers, products, buyers, orders/refunds, seller payouts, **My earnings**, categories, activity & emails, settings, 2FA |

One email = one role (a buyer cannot sign in to the Seller/Admin site and vice versa).

## Run it

```powershell
copy .env.example .env      # edit DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, SMTP_*
npm install
npm run db:push             # create / update the tables
npm run db:seed             # admin + categories
npm run db:seed-demo        # optional demo data
npm run dev                 # all three sites
```
Shop http://localhost:3000 · Seller http://localhost:3001 · Admin http://localhost:3002

## Money rules (all editable in Admin → Settings)

* **Commission**: default % for the platform, plus a custom % per seller. The rate used is saved on every sale.
* **Refund hold**: days a sale stays unavailable (default 15; 0 = instant).
* **Seller withdrawals**: any amount from the *available* balance, whenever they like. Optional minimum (default none).
* **Your own earnings** (Admin → My earnings): your commission, available after the same hold. Record your withdrawals there, any amount, any time (taking money still inside the refund window needs a tick-box confirmation).

## Emails

Set `SMTP_*` in `.env`, restart, then Admin → Settings → *Send a test email*. Without SMTP, nothing is delivered (text is only printed in the terminal and listed in Admin → Activity & emails as LOGGED).
Sent automatically: welcome, seller applied (+ alert to admin), seller approved / changes needed / rejected / suspended, product approved / rejected / suspended (with reason), purchase thank-you, password reset.
**Every admin decision also emails a record to the acting admin** (and `ADMIN_NOTIFY_EMAIL` if set). Texts live in `packages/core/src/emails.js`.

## Securing the Admin site

1. Turn on **2FA** (Admin → Settings & security).
2. Host it separately (e.g. `admin.yourdomain.com`); nothing links to it.
3. Restrict by IP with `ADMIN_ALLOWED_IPS` (or Cloudflare Access / VPN / firewall).
4. Long unique password, 32+ character `JWT_SECRET`, HTTPS.
5. No public sign-up and no email password-reset for admin. Lost password: set `ADMIN_PASSWORD` in `.env`, run `npm run db:seed -- --reset-admin-password`.
6. Watch Admin → Activity for many failed logins.

## Before you go live

* **Payments**: implement `createCheckoutSession()` in `packages/core/src/payments.js`, set `PAYMENT_PROVIDER=webhook`.
* **Files**: all three sites must share the same `STORAGE_DIR`; on several servers use S3/R2 (`packages/core/src/storage.js`).
* **Migrations** for production: `npm run db:migrate`, then `npm run db:deploy`.
* **Legal pages** are templates. Ask an accountant about tax and seller identity rules in your country.
* `npm run build` then `npm run start` (use PM2 + Nginx/Caddy for HTTPS).

## Design

One shared design system in `packages/core/tailwind-preset.js` (colours, type, components) and `packages/core/src/ui/` (logo, icons, generated covers, sidebar, sign-in layout). Fonts: Bricolage Grotesque (headings) and Manrope (text), loaded by Next.js.
