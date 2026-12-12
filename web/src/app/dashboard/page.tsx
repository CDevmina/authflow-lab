import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessChecks } from "@/components/AccessChecks";
import { ApiConsole } from "@/components/ApiConsole";
import { PendingButton } from "@/components/GoogleButton";
import { Pass } from "@/components/Pass";
import { signOutAction } from "@/components/actions";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

async function Dashboard() {
  const session = await requireSession("/dashboard");
  const { user, expires, signedInAt } = session;
  const firstName = user.name?.split(" ")[0];

  return (
    <>
      <div className="wrap page-head">
        <h1>{firstName ? `Here's your pass, ${firstName}` : "Here's your pass"}</h1>
        <p>
          This page only rendered because your session cookie checked out on the server. Everything below is
          read from that session.
        </p>
      </div>
      <div className="wrap dash">
        <Pass state="issued" user={user} signedInAt={signedInAt} expires={expires} />
        <div className="panels">
          <section className="panel" aria-labelledby="access-h">
            <h2 id="access-h">Where your pass works</h2>
            <p>Your browser just requested each route with your cookie. These are the real answers.</p>
            <AccessChecks />
          </section>
          <section className="panel" aria-labelledby="session-h">
            <h2 id="session-h">Your session</h2>
            <p>
              Stored as an encrypted, httpOnly cookie that lasts 8 hours. There&apos;s no database: sign out and
              it&apos;s gone.
            </p>
            <details className="raw">
              <summary>Show the session object</summary>
              <pre>{JSON.stringify({ user, signedInAt: new Date(signedInAt).toISOString(), expires }, null, 2)}</pre>
            </details>
            <form action={signOutAction} className="panel-actions">
              <PendingButton pendingLabel="Signing out…">Sign out</PendingButton>
            </form>
          </section>
          <section className="panel" aria-labelledby="api-h">
            <h2 id="api-h">Call the API with your pass</h2>
            <p>
              Gatehouse signs a 5-minute access token for you and calls a separate Spring Boot API on Azure. The
              API checks the signature against Gatehouse&apos;s public key, then the issuer, audience, expiry, scope and
              role. Try the calls that should fail too.
            </p>
            <ApiConsole />
          </section>
        </div>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="wrap page-head"><span className="skeleton" style={{ width: 320, height: 48 }} /></div>}>
      <Dashboard />
    </Suspense>
  );
}
