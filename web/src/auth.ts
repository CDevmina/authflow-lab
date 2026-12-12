import NextAuth, { type DefaultSession } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { roleFor, type Role } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
    signedInAt: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    signedInAt?: number;
  }
}

/**
 * Local-only shortcut so the signed-in screens can be tried without Google
 * credentials. It can't be switched on in a production build.
 */
export const demoLoginEnabled =
  process.env.NODE_ENV !== "production" && process.env.AUTH_DEMO_LOGIN === "1";

const providers: Provider[] = [Google];

if (demoLoginEnabled) {
  providers.push(
    Credentials({
      id: "demo",
      name: "Demo account",
      credentials: { role: {} },
      authorize: async (credentials) => {
        const role = credentials?.role === "admin" ? "admin" : "member";
        return role === "admin"
          ? { id: "demo-admin", name: "Ada Admin", email: "admin@demo.local" }
          : { id: "demo-member", name: "Ben Member", email: "member@demo.local" };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  pages: { signIn: "/signin", error: "/signin" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  callbacks: {
    // Refuse Google accounts whose email Google hasn't verified.
    signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    jwt({ token, user }) {
      if (user) token.signedInAt = Date.now();
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.role = roleFor(token.email);
      session.signedInAt = token.signedInAt ?? Date.now();
      return session;
    },
  },
});
