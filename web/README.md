# Gatehouse web app

The Next.js half of Gatehouse. The [main README](../README.md) explains the whole app, how to run
both halves together, and the environment variables.

Where things live (paths relative to this folder):

| File | What it does |
| --- | --- |
| `src/auth.ts` | Auth.js setup: Google, the local demo accounts, email verification, session length. |
| `src/proxy.ts` | Turns away signed-out visitors and sets the 403 status on `/admin` for members. |
| `src/lib/session.ts` | `requireSession()` and `requireRole()` for server components. |
| `src/lib/roles.ts` | Turns an email into a role. |
| `src/lib/tokens.ts` | Signs the API's access tokens and holds the signing key. |
| `src/app/.well-known/jwks.json/route.ts` | Publishes the public key the API checks signatures with. |
| `src/lib/api.ts` | Calls the API from the server. |
| `src/components/api-actions.ts` | The four API calls on the dashboard, including the forged token. |
| `src/components/ApiConsole.tsx` | Shows each answer and decodes the token that was sent. |
| `scripts/keygen.mjs` | `npm run keygen` prints a new private key for `GATEHOUSE_SIGNING_KEY`. |
