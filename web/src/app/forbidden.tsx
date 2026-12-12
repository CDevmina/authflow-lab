import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/get-session";
import { Pass } from "@/components/Pass";

async function DeniedPass() {
  const session = await getSession();
  if (!session?.user) return <Pass state="guest" />;
  return <Pass state="denied" user={session.user} signedInAt={session.signedInAt} expires={session.expires} />;
}

export default function Forbidden() {
  return (
    <div className="wrap denied">
      <Suspense fallback={<span className="skeleton" style={{ width: 300, height: 480 }} />}>
        <DeniedPass />
      </Suspense>
      <div>
        <h1>Your pass doesn&apos;t open this door</h1>
        <p>
          This page is for admins, and you&apos;re signed in as a member. The server checked your role and answered
          with a 403, which is what a member should get here.
        </p>
        <div className="hero-actions">
          <Link href="/dashboard" className="btn btn-primary">
            Back to your dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
