import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="wrap page-head" style={{ paddingBottom: 80, maxWidth: 760 }}>
      <h1>Privacy</h1>
      <p>
        Gatehouse is a demo of Google sign-in. When you sign in, Google shares your name, email address and profile
        photo with it. That&apos;s all it asks for.
      </p>
      <p>
        Those details go into an encrypted cookie in your own browser so the app can show your session. Nothing is
        written to a database, sold, or shared with anyone. Signing out deletes the cookie, and it expires by itself
        after 8 hours.
      </p>
      <p>
        When you press one of the API buttons on the dashboard, Gatehouse signs a five-minute token with your Google
        account ID, name, email and role, and sends it to Gatehouse&apos;s own API. The API reads the token to answer
        the request and doesn&apos;t store it.
      </p>
      <p>
        You can also remove Gatehouse&apos;s access at any time from your Google account under Security, Third-party
        connections.
      </p>
      <p>
        Questions: open an issue on the project&apos;s GitHub repository.
      </p>
    </div>
  );
}
