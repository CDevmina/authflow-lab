import "server-only";

/** The Spring Boot API that checks Gatehouse's tokens. It runs on Azure and sleeps when idle. */
export function apiBaseUrl(): string {
  if (process.env.GATEHOUSE_API_URL) return process.env.GATEHOUSE_API_URL.replace(/\/$/, "");
  return process.env.NODE_ENV === "production"
    ? "https://authflow-lab.victoriousisland-2e8537b5.southeastasia.azurecontainerapps.io"
    : "http://localhost:8080";
}

export type ApiResult = {
  status: number;
  ms: number;
  body: unknown;
  wwwAuthenticate?: string;
  error?: string;
};

/** Calls the API from Gatehouse's server, with the token in the Authorization header. */
export async function callApi(path: string, token?: string): Promise<ApiResult> {
  const started = Date.now();
  try {
    const res = await fetch(`${apiBaseUrl()}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
      // The API scales to zero, so the first call after a quiet spell waits for it to start.
      signal: AbortSignal.timeout(60_000),
    });
    const text = await res.text();
    let body: unknown = text;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // Not JSON; show it as text.
    }
    return {
      status: res.status,
      ms: Date.now() - started,
      body,
      wwwAuthenticate: res.headers.get("www-authenticate") ?? undefined,
    };
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    return {
      status: 0,
      ms: Date.now() - started,
      body: null,
      error: timedOut ? "The API didn't answer within 60 seconds." : "Couldn't reach the API.",
    };
  }
}
