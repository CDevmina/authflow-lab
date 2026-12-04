import "server-only";
import { connection } from "next/server";
import { auth } from "@/auth";

/**
 * Reads the session for the current request. connection() tells Next.js this
 * depends on the incoming request, so it is never baked into a static page.
 */
export async function getSession() {
  await connection();
  return auth();
}
