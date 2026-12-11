# Gatehouse: Google sign-in for Next.js

[![Gatehouse CI](https://github.com/CDevmina/authflow-lab/actions/workflows/gatehouse.yml/badge.svg)](https://github.com/CDevmina/authflow-lab/actions/workflows/gatehouse.yml)

Live at https://gatehouse-nextjs.vercel.app

Part of [authflow-lab](../README.md). File paths below are relative to this `gatehouse/` folder.

![Gatehouse home page](docs/home.png)

A small, working Next.js app that signs people in with Google through [Auth.js](https://authjs.dev) (v5). Sign in and it issues you an access pass, shows your live session, and lets you try an admin page you aren't allowed into.

It's meant as a clear reference for the pieces most apps need on day one:

- **Google sign-in** with PKCE and state checks. Accounts whose email Google hasn't verified are refused.
- **Protected pages.** `src/proxy.ts` sends signed-out visitors to `/signin`, and each page checks the session again on the server (`src/lib/session.ts`), so a wrong matcher doesn't open anything.
- **Roles.** Emails in `ADMIN_EMAILS` get the `admin` role. Everyone else is a `member`. Members who open `/admin` get a real 403 status and a designed 403 page.
- **A protected API route.** `GET /api/me` returns 401 without a session and the session as JSON with one.
- **Safe redirects.** After sign-in you go back to the page you asked for, and only to paths on this site.
- **No database.** The session is an encrypted, httpOnly JWT cookie that lasts 8 hours.

![The 403 page a member sees on /admin](docs/forbidden.png)

Built on Next.js 16 (App Router, Cache Components) and React 19.

## Run it locally

```sh
cd gatehouse
npm install
cp .env.example .env.local   # then fill it in, see below
npm run dev
```

Open http://localhost:3000.

### Without Google credentials

Set `AUTH_DEMO_LOGIN=1` in `.env.local` and the sign-in page shows two demo buttons, Member and Admin. Put `admin@demo.local` in `ADMIN_EMAILS` to make the Admin one an admin. The demo provider is only registered when `NODE_ENV` isn't `production`, so it can't be switched on in a deployed build.

### With Google

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type **Web application**.
2. Add the authorised redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<your-domain>/api/auth/callback/google`
3. Copy the client ID and secret into `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
4. Generate `AUTH_SECRET` with `npx auth secret`.

## Environment variables

| Name | What it's for |
| --- | --- |
| `AUTH_SECRET` | Encrypts the session cookie. Any long random string. |
| `AUTH_GOOGLE_ID` | Google OAuth client ID. |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret. |
| `ADMIN_EMAILS` | Comma-separated emails that get the admin role. Read on every request. |
| `AUTH_DEMO_LOGIN` | `1` shows local demo accounts. Ignored in production. |
| `AUTH_URL` | Only needed if the app runs behind a proxy that hides the real host. |

## Where things live

| File | What it does |
| --- | --- |
| `src/auth.ts` | Auth.js setup: providers, session length, callbacks for email verification and roles. |
| `src/proxy.ts` | Redirects signed-out visitors, sets the 403 status for non-admins on `/admin`. |
| `src/lib/session.ts` | `requireSession()` and `requireRole()` for server components. |
| `src/lib/roles.ts` | Turns an email into a role. |
| `src/app/api/me/route.ts` | Example protected API route. |
| `src/components/Pass.tsx` | The access pass on the home page, dashboard and 403 page. |

## Deploy

It deploys to Vercel: import the repo, set the project's Root Directory to `gatehouse`, add the environment variables above, and add the production callback URL to the Google client. `vercel.json` skips a build when a commit changes nothing under `gatehouse/`, so work on the Spring Boot lab doesn't redeploy Gatehouse. `next.config.ts` also sets `output: "standalone"`, so it runs in a container with `node .next/standalone/server.js` if you'd rather host it yourself.
