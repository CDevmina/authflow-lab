import { connection } from "next/server";
import { publicJwks } from "@/lib/tokens";

// The public key the API uses to check Gatehouse's signatures. Public by design: it can verify
// a token but never sign one.
export async function GET() {
  await connection();
  return Response.json(await publicJwks(), {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
