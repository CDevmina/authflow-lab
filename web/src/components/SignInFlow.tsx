"use client";

import { useState } from "react";

const steps = [
  {
    short: "You press Continue with Google",
    title: "The app sends you to Google",
    body: "Auth.js builds the Google URL with a random state value and a PKCE code challenge, and keeps the matching secrets in short-lived httpOnly cookies. Nothing about you is stored yet.",
    where: <>Server action in <code>src/components/actions.ts</code> calls <code>signIn(&quot;google&quot;)</code>.</>,
  },
  {
    short: "Google asks which account",
    title: "You choose an account on Google's page",
    body: "You type your password on google.com, never on this site. Google shows that the app is asking for your name, email address and profile photo, and nothing more.",
    where: <>Scopes come from the Google provider in <code>src/auth.ts</code>: <code>openid email profile</code>.</>,
  },
  {
    short: "Google sends you back",
    title: "Google redirects back with a one-time code",
    body: "The browser lands on /api/auth/callback/google. Auth.js checks the state and PKCE values match what it set in step one, so a forged or replayed callback is thrown out.",
    where: <>Handled by the catch-all route in <code>src/app/api/auth/[...nextauth]/route.ts</code>.</>,
  },
  {
    short: "The server checks who you are",
    title: "The server swaps the code and checks the account",
    body: "The code is exchanged for an ID token server to server. Sign-in is refused if Google hasn't verified the email. Your role is worked out from the ADMIN_EMAILS list.",
    where: <>The <code>signIn</code> and <code>session</code> callbacks in <code>src/auth.ts</code>, roles in <code>src/lib/roles.ts</code>.</>,
  },
  {
    short: "You get a session cookie",
    title: "You get an encrypted session cookie",
    body: "Auth.js writes an encrypted JWT into an httpOnly, SameSite=Lax cookie that lasts 8 hours. Page scripts can't read it. Every protected request checks it twice: once in the proxy and again in the page.",
    where: <>Proxy in <code>src/proxy.ts</code>, page checks in <code>src/lib/session.ts</code>.</>,
  },
];

export function SignInFlow() {
  const [active, setActive] = useState(0);
  const step = steps[active];
  return (
    <div className="flow">
      <ol className="flow-steps">
        {steps.map((s, i) => (
          <li key={s.short}>
            <button type="button" aria-pressed={i === active} onClick={() => setActive(i)}>
              <span className="flow-num">{i + 1}</span>
              {s.short}
            </button>
          </li>
        ))}
      </ol>
      <div className="flow-detail" aria-live="polite">
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        <div className="flow-where">{step.where}</div>
      </div>
    </div>
  );
}
