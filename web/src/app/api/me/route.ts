import { auth } from "@/auth";

// A protected API route: 401 without a session, the session otherwise.
export const GET = auth((req) => {
  if (!req.auth) {
    return Response.json({ error: "Sign in to call this endpoint." }, { status: 401 });
  }
  const { user, expires } = req.auth;
  return Response.json({ user, expires });
});
