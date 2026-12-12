import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/get-session";
import { Pass } from "@/components/Pass";
import { SignInFlow } from "@/components/SignInFlow";
import { SignInForm } from "@/components/SignInForm";

async function HeroActions() {
  const session = await getSession();
  if (session?.user) {
    return (
      <>
        <Link href="/dashboard" className="btn btn-primary">
          Open your dashboard
        </Link>
        <span className="hero-note">You&apos;re signed in as {session.user.email}.</span>
      </>
    );
  }
  return (
    <>
      <SignInForm />
      <span className="hero-note">Only your name, email and photo are requested.</span>
    </>
  );
}

const included = [
  ["Google sign-in through Auth.js v5", "OAuth 2.0 with PKCE and state checks. Unverified Google emails are turned away."],
  ["Protected pages", "A proxy sends signed-out visitors to the sign-in page, and each page checks the session again on the server."],
  ["Admin-only area", "Roles come from an allowlist of emails. Members who open /admin get a proper 403 page, not a blank screen."],
  ["A separate API that trusts tokens, not cookies", "A Spring Boot API on Azure checks each token's signature against Gatehouse's public key, then its issuer, audience, expiry, scope and role."],
  ["Tokens you can read", "Every API call on the dashboard shows the token that was sent, decoded claim by claim, plus the calls that should fail."],
  ["No database needed", "Sessions live in an encrypted cookie. Adding a database adapter later is a few lines."],
  ["Safe redirects", "After sign-in you return to the page you asked for, and only to paths on this site."],
];

export default function Home() {
  return (
    <>
      <section className="wrap hero">
        <div>
          <h1>Sign in with Google, see what you get</h1>
          <p className="hero-lede">
            Gatehouse signs you in with Google, gives you an access pass, and lets you call a separate API
            with it. Try the admin page and the admin API as a member and watch both turn you away.
          </p>
          <div className="hero-actions">
            <Suspense fallback={<span className="skeleton" style={{ width: 240, height: 48 }} />}>
              <HeroActions />
            </Suspense>
          </div>
        </div>
        <div className="hero-pass">
          <Pass state="guest" swing />
        </div>
      </section>

      <section className="wrap section" id="how-it-works">
        <h2>What happens when you press the button</h2>
        <p className="section-lede">
          Seven steps from the click to an answer from the API. Pick one to see what it does and where it lives in
          the code.
        </p>
        <SignInFlow />
      </section>

      <section className="wrap section">
        <h2>What&apos;s in the box</h2>
        <dl className="included">
          {included.map(([t, d]) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
