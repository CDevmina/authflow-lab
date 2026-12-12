"use server";

import { decodeJwt, decodeProtectedHeader } from "jose";
import { auth } from "@/auth";
import { callApi, type ApiResult } from "@/lib/api";
import { issueAccessToken } from "@/lib/tokens";

export type CallKind = "me" | "report" | "no-token" | "tampered";

const calls: Record<CallKind, { path: string; token: "real" | "none" | "tampered" }> = {
  me: { path: "/api/me", token: "real" },
  report: { path: "/api/admin/report", token: "real" },
  "no-token": { path: "/api/me", token: "none" },
  tampered: { path: "/api/me", token: "tampered" },
};

export type CallOutcome = ApiResult & {
  kind: CallKind;
  path: string;
  token?: string;
  header?: Record<string, unknown>;
  claims?: Record<string, unknown>;
};

/**
 * Rewrites the payload to claim to be a different admin, without re-signing it. The signature
 * no longer matches, so the API must refuse it however convincing the claims look.
 */
function tamper(token: string): string {
  const [header, payload, signature] = token.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  claims.sub = "someone-else";
  claims.email = "owner@example.com";
  claims.roles = ["admin"];
  claims.scope = "profile:read reports:read";
  return [header, Buffer.from(JSON.stringify(claims)).toString("base64url"), signature].join(".");
}

export async function callApiAction(kind: CallKind): Promise<CallOutcome> {
  const session = await auth();
  if (!session?.user) throw new Error("Sign in first.");
  const call = calls[kind];
  if (!call) throw new Error("Unknown call.");

  let token: string | undefined;
  if (call.token !== "none") {
    token = await issueAccessToken(session.user);
    if (call.token === "tampered") token = tamper(token);
  }
  const result = await callApi(call.path, token);
  return {
    ...result,
    kind,
    path: call.path,
    token,
    header: token ? decodeProtectedHeader(token) : undefined,
    claims: token ? decodeJwt(token) : undefined,
  };
}
