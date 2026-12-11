import "server-only";
import { forbidden, redirect } from "next/navigation";
import { getSession } from "@/lib/get-session";
import type { Role } from "@/lib/roles";

/** Returns the session or sends the visitor to sign in. */
export async function requireSession(from: string) {
  const session = await getSession();
  if (!session?.user) redirect(`/signin?callbackUrl=${encodeURIComponent(from)}`);
  return session;
}

/** Like requireSession, but renders the 403 page when the role doesn't match. */
export async function requireRole(role: Role, from: string) {
  const session = await requireSession(from);
  if (session.user.role !== role) forbidden();
  return session;
}
