import "server-only";
import { randomUUID } from "node:crypto";
import { exportJWK, generateKeyPair, importJWK, SignJWT, type CryptoKey, type JWK } from "jose";
import type { Role } from "@/lib/roles";

/**
 * Gatehouse signs a short-lived access token for the API after you sign in with Google.
 * The API never sees the session cookie or Google's tokens: it only trusts what this file signs,
 * and checks the signature against the public key published at /.well-known/jwks.json.
 *
 * A real product would usually let an identity provider (Auth0, Entra ID, Asgardeo, Keycloak)
 * issue these tokens. Doing it here keeps every step visible in one codebase.
 */

const ALG = "RS256";
export const TOKEN_LIFETIME_SECONDS = 5 * 60;

export const AUDIENCE = process.env.GATEHOUSE_AUDIENCE ?? "gatehouse-api";

export function issuer(): string {
  if (process.env.GATEHOUSE_ISSUER) return process.env.GATEHOUSE_ISSUER;
  return process.env.NODE_ENV === "production" ? "https://gatehouse-nextjs.vercel.app" : "http://localhost:3000";
}

/** What each role may ask the API for. */
export function scopesFor(role: Role): string[] {
  return role === "admin" ? ["profile:read", "reports:read"] : ["profile:read"];
}

type SigningKey = { privateKey: CryptoKey; publicJwk: JWK; kid: string };

const PRIVATE_PARTS = ["d", "p", "q", "dp", "dq", "qi"] as const;

async function loadKey(): Promise<SigningKey> {
  const raw = process.env.GATEHOUSE_SIGNING_KEY;
  if (raw) {
    let jwk: JWK;
    try {
      jwk = JSON.parse(raw) as JWK;
    } catch {
      throw new Error("GATEHOUSE_SIGNING_KEY must be a private RSA key in JWK (JSON) form. Run npm run keygen.");
    }
    if (jwk.kty !== "RSA" || !jwk.d || !jwk.kid) {
      throw new Error("GATEHOUSE_SIGNING_KEY must be a private RSA JWK with a kid. Run npm run keygen.");
    }
    const publicJwk: JWK = { ...jwk, alg: ALG, use: "sig" };
    for (const part of PRIVATE_PARTS) delete publicJwk[part];
    return { privateKey: (await importJWK(jwk, ALG)) as CryptoKey, publicJwk, kid: jwk.kid };
  }
  // Refuse to guess in production: a key made up at start-up would change on every cold start.
  if (process.env.NODE_ENV === "production") {
    throw new Error("GATEHOUSE_SIGNING_KEY is not set. Generate one with npm run keygen.");
  }
  // Local development only: a throwaway key that lives as long as the dev server.
  const { privateKey, publicKey } = await generateKeyPair(ALG, { extractable: true });
  const kid = `dev-${randomUUID().slice(0, 8)}`;
  return { privateKey, publicJwk: { ...(await exportJWK(publicKey)), kid, alg: ALG, use: "sig" }, kid };
}

const cache = globalThis as unknown as { gatehouseKey?: Promise<SigningKey> };
function signingKey(): Promise<SigningKey> {
  cache.gatehouseKey ??= loadKey();
  return cache.gatehouseKey;
}

/** The public half, served as a JWK Set so the API can check signatures. */
export async function publicJwks(): Promise<{ keys: JWK[] }> {
  return { keys: [(await signingKey()).publicJwk] };
}

export type TokenUser = { id: string; email?: string | null; name?: string | null; role: Role };

/** Signs a 5-minute access token for the API, carrying the user's role and the scopes it allows. */
export async function issueAccessToken(user: TokenUser): Promise<string> {
  const { privateKey, kid } = await signingKey();
  return new SignJWT({
    email: user.email ?? undefined,
    name: user.name ?? undefined,
    roles: [user.role],
    scope: scopesFor(user.role).join(" "),
  })
    .setProtectedHeader({ alg: ALG, kid, typ: "at+jwt" })
    .setIssuer(issuer())
    .setAudience(AUDIENCE)
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_LIFETIME_SECONDS}s`)
    .setJti(randomUUID())
    .sign(privateKey);
}
