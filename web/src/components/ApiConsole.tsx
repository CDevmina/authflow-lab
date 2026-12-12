"use client";

import { useState, useTransition } from "react";
import { callApiAction, type CallKind, type CallOutcome } from "@/components/api-actions";

const buttons: { kind: CallKind; label: string; expect: string }[] = [
  { kind: "me", label: "Your token → GET /api/me", expect: "Any valid Gatehouse token" },
  { kind: "report", label: "Your token → GET /api/admin/report", expect: "Needs reports:read and the admin role" },
  { kind: "no-token", label: "No token → GET /api/me", expect: "Should be refused with 401" },
  { kind: "tampered", label: "Forged token → GET /api/me", expect: "Claims rewritten to another admin, not re-signed: 401" },
];

const claimNotes: Record<string, string> = {
  iss: "Who signed it. The API only accepts Gatehouse.",
  aud: "Who it's for. A token minted for another service is refused.",
  sub: "Your Google account ID. Stays the same if your email changes.",
  email: "Copied from your Google sign-in.",
  name: "Copied from your Google sign-in.",
  roles: "Worked out on Gatehouse's server from the admin list.",
  scope: "What this token may be used for. Admins also get reports:read.",
  iat: "Issued at.",
  exp: "Expires at, 5 minutes later. The API also refuses tokens that claim to last longer than 10.",
  jti: "A unique ID for this token.",
};

function when(value: unknown) {
  return typeof value === "number" ? new Date(value * 1000).toLocaleTimeString() : undefined;
}

function show(value: unknown) {
  return Array.isArray(value) ? value.join(", ") : String(value);
}

function TokenParts({ token }: { token: string }) {
  const [h, p, s] = token.split(".");
  return (
    <p className="jwt" aria-label="The raw token: header, payload and signature">
      <span className="jwt-h">{h}</span>.<span className="jwt-p">{p}</span>.<span className="jwt-s">{s}</span>
    </p>
  );
}

function Result({ r }: { r: CallOutcome }) {
  const ok = r.status >= 200 && r.status < 300;
  return (
    <div className="api-result">
      <div className="api-result-head">
        <code>GET {r.path}</code>
        <span className={`verdict verdict-${ok ? "ok" : "no"}`}>{r.status || "no answer"}</span>
        <span className="api-ms">{r.ms} ms</span>
      </div>
      {r.error && <p className="api-note">{r.error}</p>}
      {r.wwwAuthenticate && (
        <p className="api-note">
          WWW-Authenticate: <code>{r.wwwAuthenticate}</code>
        </p>
      )}
      {r.body !== null && r.body !== "" && <pre>{JSON.stringify(r.body, null, 2)}</pre>}

      {r.token ? (
        <details className="raw" open={r.kind === "me"}>
          <summary>The token Gatehouse sent</summary>
          <TokenParts token={r.token} />
          <table className="access claims">
            <tbody>
              {Object.entries(r.claims ?? {}).map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">
                    <code>{k}</code>
                  </th>
                  <td>
                    {show(v)}
                    {when(v) && k !== "jti" && <span className="claim-time"> ({when(v)})</span>}
                    {claimNotes[k] && <span className="claim-note">{claimNotes[k]}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="api-note">
            Header: <code>{JSON.stringify(r.header)}</code>
          </p>
        </details>
      ) : (
        <p className="api-note">No Authorization header was sent.</p>
      )}
    </div>
  );
}

export function ApiConsole() {
  const [result, setResult] = useState<CallOutcome | null>(null);
  const [running, setRunning] = useState<CallKind | null>(null);
  const [pending, startTransition] = useTransition();

  function run(kind: CallKind) {
    setRunning(kind);
    startTransition(async () => {
      setResult(await callApiAction(kind));
      setRunning(null);
    });
  }

  return (
    <>
      <div className="api-buttons">
        {buttons.map((b) => (
          <button key={b.kind} type="button" className="api-btn" disabled={pending} onClick={() => run(b.kind)}>
            <span>{running === b.kind ? "Calling…" : b.label}</span>
            <small>{b.expect}</small>
          </button>
        ))}
      </div>
      {pending && (
        <p className="api-note">The API sleeps when nobody is using it, so the first call can take up to 30 seconds.</p>
      )}
      {result && !pending && <Result r={result} />}
    </>
  );
}
