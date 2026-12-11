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
  ["Protected API route", "/api/me answers 401 without a session and returns the session as JSON with one."],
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
            Gatehouse is a small Next.js app with real Google sign-in. Sign in and it issues you a pass, shows
            your live session, and lets you try a page you&apos;re not allowed into.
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
          Five steps between the click and the dashboard. Pick one to see what it does and where it lives in the
          code.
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
