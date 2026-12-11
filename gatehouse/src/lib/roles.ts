export type Role = "admin" | "member";

/**
 * Admins are listed by email in ADMIN_EMAILS (comma separated).
 * Everyone else who signs in is a member. Reading this on every request
 * means a change to the env var applies without anyone signing in again.
 */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function roleFor(email?: string | null): Role {
  if (!email) return "member";
  return adminEmails().includes(email.toLowerCase()) ? "admin" : "member";
}
