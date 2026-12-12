"use client";

import { useCallback, useEffect, useState } from "react";

type Verdict = "wait" | "ok" | "no";
type Check = { label: string; path: string; how: string; verdict: Verdict; status?: number };

const initial: Check[] = [
  { label: "Your dashboard", path: "/dashboard", how: "Any signed-in user", verdict: "wait" },
  { label: "Session route", path: "/api/session", how: "Any signed-in user", verdict: "wait" },
  { label: "Admin room", path: "/admin", how: "Admins only", verdict: "wait" },
];

export function AccessChecks() {
  const [checks, setChecks] = useState(initial);

  const run = useCallback(async () => {
    setChecks(initial);
    const results = await Promise.all(
      initial.map(async (c) => {
        try {
          const res = await fetch(c.path, { redirect: "manual", cache: "no-store" });
          return { ...c, status: res.status, verdict: (res.ok ? "ok" : "no") as Verdict };
        } catch {
          return { ...c, verdict: "no" as Verdict };
        }
      }),
    );
    setChecks(results);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs the checks once on mount
    void run();
  }, [run]);

  return (
    <>
      <table className="access">
        <thead>
          <tr>
            <th scope="col">Route</th>
            <th scope="col">Who can open it</th>
            <th scope="col">You</th>
          </tr>
        </thead>
        <tbody>
          {checks.map((c) => (
            <tr key={c.path}>
              <td>
                <a href={c.path} className="link-btn">
                  {c.path}
                </a>
              </td>
              <td>{c.how}</td>
              <td>
                <span className={`verdict verdict-${c.verdict}`}>
                  {c.verdict === "wait" ? "Checking" : c.verdict === "ok" ? `Allowed · ${c.status}` : `Blocked · ${c.status ?? "error"}`}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="panel-actions">
        <button type="button" className="link-btn" onClick={() => void run()}>
          Run the checks again
        </button>
      </div>
    </>
  );
}
