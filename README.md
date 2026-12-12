# Gatehouse

[![API CI](https://github.com/CDevmina/gatehouse/actions/workflows/ci.yml/badge.svg)](https://github.com/CDevmina/gatehouse/actions/workflows/ci.yml)
[![Web CI](https://github.com/CDevmina/gatehouse/actions/workflows/web.yml/badge.svg)](https://github.com/CDevmina/gatehouse/actions/workflows/web.yml)

**Live:** https://gatehouse-nextjs.vercel.app

Gatehouse signs you in with Google, then lets you call a separate API with an access token it
signed for you. The API is a Spring Boot service on Azure. It never sees your session cookie or
anything from Google. It only trusts Gatehouse's signature, and it decides what you may do from the
scopes and role inside the token.

![Gatehouse home page](docs/img/home.png)

Sign in and the dashboard gives you four calls to make:

| Call | What should happen |
|---|---|
| Your token to `GET /api/me` | 200, with what the API read from your token |
| Your token to `GET /api/admin/report` | 200 for admins, 403 for members |
| No token to `GET /api/me` | 401 |
| A forged token to `GET /api/me` | 401. The claims were rewritten to another admin but not re-signed |

Each answer shows the status, the response, the `WWW-Authenticate` header on a refusal, and the
token that was sent, decoded claim by claim.

![The API console on the dashboard](docs/img/api-console.png)

## How a request gets through

```mermaid
sequenceDiagram
    autonumber
    actor U as Browser
    participant W as Gatehouse (Next.js, Vercel)
    participant G as Google
    participant A as Gatehouse API (Spring Boot, Azure)

    U->>W: Continue with Google
    W-->>U: 302 to Google with state and PKCE code_challenge
    U->>G: sign in, pick an account
    G-->>U: 302 back with a one-time code
    U->>W: /api/auth/callback/google?code=...&state=...
    W->>G: swap the code (with code_verifier) for an ID token
    W->>W: refuse unverified emails, work out the role from ADMIN_EMAILS
    W-->>U: encrypted httpOnly session cookie

    Note over U,A: Calling the API
    U->>W: "Your token to /api/admin/report"
    W->>W: sign a 5-minute RS256 token: sub, roles, scope, aud=gatehouse-api
    W->>A: GET /api/admin/report, Authorization: Bearer ...
    A->>W: GET /.well-known/jwks.json (first call only, then cached)
    A->>A: check signature, typ, iss, aud, exp, lifetime, then scope and role
    A-->>W: 200, or 403 insufficient_scope, or 401 invalid_token
    W-->>U: show the answer and the decoded token
```

The home page walks through the same steps. Click one to see what it does and which file does it:

![The sign-in walkthrough](docs/img/flow.png)

## What's in it

**Web app (`web/`).** Next.js 16 with the App Router, React 19 and Auth.js v5.

- Google sign-in with PKCE and state checks. Accounts whose email Google hasn't verified are refused.
- Roles: emails in `ADMIN_EMAILS` are admins, everyone else is a member. The list is read on every
  request, so a change applies without anyone signing in again.
- Pages are guarded twice: `src/proxy.ts` turns away signed-out visitors, and each page checks the
  session again on the server. A member who opens `/admin` gets a real 403 status and a 403 page.
- `src/lib/tokens.ts` signs the API's access tokens. Members get the `profile:read` scope and admins
  also get `reports:read`. Tokens last 5 minutes, carry `typ: at+jwt` (RFC 9068), and are signed
  with a private key that only the server holds. The public half is published at
  `/.well-known/jwks.json`.
- No database. The session is an encrypted cookie that lasts 8 hours.

**API (`api/`).** Spring Boot 3.5 on Java 21, as a stateless OAuth 2.0 resource server.

- Verifies each token's RS256 signature against Gatehouse's published keys, fetched on the first
  call and cached.
- Then checks `typ`, issuer, audience, expiry, a 10-minute cap on how long a token may claim to
  live, and that it has a subject. See `TokenValidators`.
- `/api/admin/report` needs both the `reports:read` scope and the `admin` role. A token with only
  one of them gets a 403.
- Refusals keep the standard `WWW-Authenticate: Bearer error="..."` header and add a short JSON body
  that says why.
- 18 tests: the access rules with MockMvc, and real signed tokens with the wrong key, issuer,
  audience, type or lifetime.
- Dockerfile (layered jar, JRE on Alpine, non-root), a Helm chart, and a pipeline that tests,
  installs the chart on a kind cluster, pushes to GHCR and can deploy to Azure Container Apps.

### Who signs the tokens

Here Gatehouse signs its own access tokens, so every step is in one codebase you can read. A
production system would normally have an identity provider (Auth0, Microsoft Entra ID, Asgardeo,
Keycloak) issue them, with key rotation and revocation handled for you. The API wouldn't change
much: it would point `GATEHOUSE_ISSUER` and `GATEHOUSE_JWKS_URI` at the provider.

## Run it locally

You need Node 24 and Java 21.

```bash
# Terminal 1: the API, trusting a local web app
cd api
GATEHOUSE_ISSUER=http://localhost:3000 ./mvnw spring-boot:run

# Terminal 2: the web app
cd web
npm install
cp .env.example .env.local   # set AUTH_SECRET (npx auth secret) and AUTH_DEMO_LOGIN=1
npm run dev
```

Open http://localhost:3000. With `AUTH_DEMO_LOGIN=1` the sign-in page has Member and Admin demo
buttons, so you don't need Google credentials. Put `admin@demo.local` in `ADMIN_EMAILS` to make the
Admin one an admin. Demo sign-in is never registered in a production build.

Locally the web app makes a throwaway signing key at start-up. In production it refuses to start
issuing tokens without `GATEHOUSE_SIGNING_KEY`.

Tests:

```bash
cd api && ./mvnw verify
cd web && npm run lint && npm run build
```

## Environment variables

Web app:

| Name | What it's for |
|---|---|
| `AUTH_SECRET` | Encrypts the session cookie. |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth client (Web application). Redirect URI: `https://<host>/api/auth/callback/google`. |
| `ADMIN_EMAILS` | Comma-separated emails that get the admin role. |
| `GATEHOUSE_SIGNING_KEY` | Private RSA key in JWK form that signs API tokens. Make one with `npm run keygen`. |
| `GATEHOUSE_API_URL` | Where the API runs. Defaults to the live API in production. |
| `GATEHOUSE_ISSUER` | The `iss` claim. Defaults to the live URL in production. |
| `AUTH_DEMO_LOGIN` | `1` shows the local demo accounts. Ignored in production. |

API: `GATEHOUSE_ISSUER`, `GATEHOUSE_JWKS_URI` and `GATEHOUSE_AUDIENCE`. All three default to the
live Gatehouse, so the deployed API needs no settings and holds no secrets.

## Deployment

- Web app: Vercel, with the project's Root Directory set to `web`. `web/vercel.json` skips a
  build when a commit doesn't touch `web/`.
- API: Azure Container Apps on the Consumption plan, scaled to zero when idle, so the first
  call after a quiet spell takes a few seconds while it starts. Setup is in
  [docs/azure-setup.md](docs/azure-setup.md). The image is published as
  `ghcr.io/cdevmina/authflow-lab`, the project's first name, because the live app pulls that name.
- Kubernetes: `kind create cluster && ./ci/kind/smoke-test.sh` builds the image, installs
  `charts/gatehouse-api` and checks health and the 401s. CI runs the same script.

## Secrets

Nothing secret is committed. The Google client secret, `AUTH_SECRET` and the signing key live in
Vercel's environment variables and a git-ignored `.env.local`. The API needs no secrets because it
only holds public keys. CI runs gitleaks over the whole history on every pull request.

## History

This repo started as authflow-lab, a Spring Boot app that logged in through Asgardeo or Keycloak and
showed every request and token of the login. That version is described in a Medium article and is
kept at the `authflow-lab-v1` tag. Gatehouse began in its own repo and moved here with its full
history.
