# KickOff Arena: Super Admin Console

A separate Next.js app for the platform owner. It is kept apart from the [main site](https://github.com/ARGHYAHACKED/efootball_FRONTEND) so staff tooling isn't shipped to players. It talks to the same [backend API](https://github.com/ARGHYAHACKED/efootball_backend).

> Shared enums and types live in [`shared/`](shared/) and are built automatically on install. The same folder exists in all three repos: when you change it, copy the change to the other two.

## What's inside

- Platform overview and financial analytics
- Admins: add, promote, change permissions, remove access
- Roles & permissions matrix
- Platform settings (registrations, paid entry, approvals, maintenance mode, competition rules), commission rate, payment gateway status
- Audit logs, security events and system health
- Account security and notifications

Only **super admin** accounts can sign in. Anyone else is refused, and the API enforces the same rule on every request. Admins use the Admin area on the main site.

## Run locally

Requires Node 22+ and the backend running (default `http://localhost:4000`).

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3001
```

## Deploy on Vercel

1. **Add New > Project**, import this repo (Next.js defaults are fine).
2. Environment variables (read at build time, so set them before the first deploy and redeploy after changes):

| Variable | Value |
|---|---|
| `BACKEND_URL` | Render backend URL, e.g. `https://efootball-backend.onrender.com` |
| `NEXT_PUBLIC_SOCKET_URL` | The same Render URL |
| `NEXT_PUBLIC_MAIN_SITE_URL` | The main site URL, for the "Admin area" and password-reset links |

3. On the backend (Render), add this console's URL to `FRONTEND_URL`, after the main site: `https://main-site.vercel.app,https://console.vercel.app`. The first URL is used in emails.
4. On the main site, set `NEXT_PUBLIC_SUPERADMIN_URL` to this console's URL so super admins get a link to it.

## First super admin

Register on the main site, then run `npm run create-super-admin -- <username>` in the backend repo against the production database (see the backend README).
