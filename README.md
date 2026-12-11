# authflow-lab

[![Lab CI](https://github.com/CDevmina/authflow-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/CDevmina/authflow-lab/actions/workflows/ci.yml)
[![Gatehouse CI](https://github.com/CDevmina/authflow-lab/actions/workflows/gatehouse.yml/badge.svg)](https://github.com/CDevmina/authflow-lab/actions/workflows/gatehouse.yml)

Two working sign-in apps in one repo:

| | What it is | Stack | Live |
|---|---|---|---|
| [Gatehouse](gatehouse/) | "Sign in with Google" for a website, with roles, a locked admin area and a protected API | Next.js 16, Auth.js v5, Google OAuth | https://gatehouse-nextjs.vercel.app |
| [The lab](#the-lab-oauth-20-step-by-step) | Logs you in through Asgardeo or Keycloak and shows every request and token of the login | Spring Boot 3.5, Java 21, Helm, Azure | [authflow-lab on Azure](https://authflow-lab.victoriousisland-2e8537b5.southeastasia.azurecontainerapps.io) |

Gatehouse is the one to copy from if you want Google sign-in in your own app. The lab is for
seeing what actually happens behind a "Sign in" button.

## Gatehouse: Google sign-in for Next.js

![Gatehouse home page](gatehouse/docs/home.png)

Sign in with Google and Gatehouse issues you an access pass, shows your live session, and lets you
try an admin page you aren't allowed into. It covers what most apps need on day one:

- Google sign-in through Auth.js with PKCE and state checks. Accounts whose email Google hasn't
  verified are refused.
- Signed-out visitors are sent to `/signin`, and every protected page checks the session again
  on the server, so a wrong route matcher doesn't open anything.
- Emails listed in `ADMIN_EMAILS` get the `admin` role and everyone else is a `member`. A member
  who opens `/admin` gets a real 403 status and a proper 403 page.
- `GET /api/me` answers 401 without a session and returns the session as JSON with one.
- After sign-in you go back to the page you asked for, and only to paths on this site.
- No database: the session is an encrypted, httpOnly cookie that lasts 8 hours.

```bash
cd gatehouse
npm install
cp .env.example .env.local   # set AUTH_DEMO_LOGIN=1 to try it without Google credentials
npm run dev
```

Setup for your own Google client, the environment variables and a map of the code are in
[gatehouse/README.md](gatehouse/README.md). Gatehouse started in its own repo
(`nextjs-google-auth`) and moved here with its full history.

## The lab: OAuth 2.0 step by step

A Spring Boot app that logs you in through Asgardeo or Keycloak with the OAuth 2.0 authorization
code flow and PKCE, then shows you the ID token and access token it got back with every claim
explained. It also has a small API that checks those tokens, so you can watch a normal user get a
403 on the admin endpoint, and a logout that ends the session at the provider too.

**Live:** https://authflow-lab.victoriousisland-2e8537b5.southeastasia.azurecontainerapps.io (it scales to zero, so the first visit after a quiet spell is slow while it starts)

![Home page with an example JWT split into its parts](docs/img/home.png)

The home page walks through all eleven requests of the login as an animated sequence diagram. You can step through it or click any arrow:

![Login flow walkthrough](docs/img/flow.png)

After logging in, the token inspector decodes both tokens and colours each part:

![Token inspector](docs/img/tokens.png)

### What's in it

- Spring Boot 3.5 on Java 21, Thymeleaf pages, no JavaScript build.
- `oauth2Login` as a confidential client with PKCE switched on (Spring only does that by default
  for public clients). See `SecurityConfig`.
- `/api/**` is a stateless resource server. `/api/me` takes any valid access token.
  `/api/admin/report` needs the `authflow:admin` scope, or on Keycloak the `admin` realm role.
- Logout uses OIDC RP-initiated logout: the browser goes to the provider's `end_session_endpoint`
  with `id_token_hint`, so the next login asks for a password again.
- 22 tests with spring-security-test: 401 and 403 rules, PKCE parameters on the authorization
  request, the logout redirect, CSRF on logout, and that a browser session can't unlock the API.
- Dockerfile (layered jar, JRE on Alpine, non-root), a Helm chart, and a GitHub Actions pipeline
  that tests, installs the chart on a kind cluster, pushes to GHCR and deploys to Azure.

### The login flow

```mermaid
sequenceDiagram
    autonumber
    actor U as Browser
    participant A as authflow-lab
    participant P as Asgardeo / Keycloak
    participant R as /api (resource server)

    U->>A: GET /tokens
    A->>A: make state, nonce, PKCE code_verifier
    A-->>U: 302 to /authorize with code_challenge (S256)
    U->>P: GET /authorize?response_type=code&code_challenge=...
    P->>U: login page
    U->>P: username + password
    P-->>U: 302 to /login/oauth2/code/... with code and state
    U->>A: GET /login/oauth2/code/...?code=...&state=...
    A->>P: POST /token with code, code_verifier, client secret
    P-->>A: ID token, access token, refresh token
    A->>P: GET JWKS (public keys)
    A->>A: check ID token signature, iss, aud, exp, nonce
    A-->>U: session cookie, show token inspector

    Note over U,R: Calling the API
    U->>A: GET /api-demo?call=admin
    A->>R: GET /api/admin/report, Authorization: Bearer access token
    R->>R: check signature, iss, aud, exp, then scope or role
    R-->>A: 200, or 403 insufficient_scope
    A-->>U: show status and why

    Note over U,P: Logout
    U->>A: POST /logout (with CSRF token)
    A-->>U: 302 to end_session_endpoint with id_token_hint
    U->>P: end session
    P-->>U: 302 back to post_logout_redirect_uri
```

![A user without the admin role gets 403](docs/img/api-403.png)

### Run it locally

You need Java 21. Docker is only needed for the Keycloak option.

#### Quickest: local Keycloak, no account needed

```bash
docker compose up -d
SPRING_PROFILES_ACTIVE=keycloak ./mvnw spring-boot:run
```

Open http://localhost:8080 and log in as `alice` / `alice` (has the admin role) or `bob` / `bob`
(doesn't). These users only exist in the local Keycloak started by `docker-compose.yml`.

#### With Asgardeo

```bash
cp .env.example .env      # fill in your org, client ID and secret
set -a; . ./.env; set +a
./mvnw spring-boot:run
```

#### Tests

```bash
./mvnw verify
```

### Point it at your own tenant

#### Asgardeo

Full click-by-click steps are in [docs/asgardeo-setup.md](docs/asgardeo-setup.md). In short:

1. Create a Traditional Web Application (OpenID Connect).
2. Authorized redirect URL: `http://localhost:8080/login/oauth2/code/asgardeo`. Allowed origin:
   `http://localhost:8080`.
3. In the Protocol tab: grant types Code and Refresh Token, PKCE mandatory, access token type JWT.
4. Create an API resource with the scope `authflow:admin`, authorize it for the app with
   role-based access, and create an `admin` role that grants that scope.
5. Set these environment variables:

| Variable | Example |
|---|---|
| `ASGARDEO_ORG` | `myorg` (the part after `/t/` in your Asgardeo URLs) |
| `ASGARDEO_CLIENT_ID` | from the app's Protocol tab |
| `ASGARDEO_CLIENT_SECRET` | from the app's Protocol tab |
| `ADMIN_SCOPE` | `authflow:admin` (change it if your scope is named differently) |

The issuer the app uses is `https://api.asgardeo.io/t/<ASGARDEO_ORG>/oauth2/token`. Spring reads
the rest (authorize, token, JWKS and end-session URLs) from the provider's discovery document.

#### Keycloak

Use the `keycloak` profile and set:

| Variable | Default |
|---|---|
| `KEYCLOAK_ISSUER` | `http://localhost:8180/realms/authflow` |
| `KEYCLOAK_CLIENT_ID` | `authflow-lab` |
| `ROLES_CLAIM` | `realm_access.roles` |
| `ADMIN_ROLE` | `admin` |

Your client needs the redirect URI `http://<host>/login/oauth2/code/keycloak`, PKCE S256, a
post-logout redirect URI of `http://<host>/`, and an audience mapper that puts the client ID in the
access token's `aud`. `keycloak/authflow-realm.json` has a working example.

### Kubernetes

```bash
kind create cluster
./ci/kind/smoke-test.sh
```

That builds the image, loads it into kind, starts a throwaway Keycloak, installs the chart and
checks health, the 401 on the API and PKCE on the login redirect. CI runs the same script.

To install against Asgardeo instead:

```bash
kubectl create secret generic authflow-lab-idp \
  --from-literal=ASGARDEO_CLIENT_ID=... --from-literal=ASGARDEO_CLIENT_SECRET=...
helm install authflow charts/authflow-lab \
  --set config.ASGARDEO_ORG=myorg --set existingSecret=authflow-lab-idp
```

### Deploying to Azure

The live site runs on Azure Container Apps, scaled to zero when idle. GitHub Actions logs in to
Azure with OpenID Connect federation, so there is no Azure password in the repo or in GitHub
secrets. The one-time setup is in [docs/azure-setup.md](docs/azure-setup.md).

## Secrets

Nothing secret is committed in either app. Gatehouse's Google client secret and `AUTH_SECRET` live
in Vercel's environment variables and a git-ignored `.env.local`. The Asgardeo client secret comes from an environment variable, a
Kubernetes Secret or a Container Apps secret. `.env` is git-ignored, and CI runs gitleaks on every
push. The Keycloak client is public (no secret), and the `alice`/`bob` passwords only exist in the
local test realm. Gatehouse's demo accounts only exist outside production builds.
