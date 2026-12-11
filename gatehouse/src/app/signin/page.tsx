import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { demoLoginEnabled } from "@/auth";
import { getSession } from "@/lib/get-session";
import { PendingButton } from "@/components/GoogleButton";
import { SignInForm } from "@/components/SignInForm";
import { signInAsDemo } from "@/components/actions";

export const metadata: Metadata = { title: "Sign in" };

const errors: Record<string, string> = {
  AccessDenied: "Google didn't confirm that email address, so sign-in was refused. Try an account with a verified email.",
  Configuration: "Sign-in isn't set up on the server yet. The Google client ID, secret or AUTH_SECRET is missing.",
  OAuthCallbackError: "Google sent back an answer that didn't match this sign-in attempt. Start again from this page.",
  Verification: "That sign-in link has expired or was already used. Start again from this page.",
};

async function SignInBody({ searchParams }: { searchParams: PageProps<"/signin">["searchParams"] }) {
  const params = await searchParams;
  const raw = typeof params.callbackUrl === "string" ? params.callbackUrl : "/dashboard";
  const callbackUrl = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
  const error = typeof params.error === "string" ? params.error : null;

  const session = await getSession();
  if (session?.user) redirect(callbackUrl);

  return (
    <>
      {callbackUrl !== "/dashboard" && (
        <p className="fine" style={{ marginTop: 8 }}>
          You need to sign in to open <code>{callbackUrl}</code>.
        </p>
      )}
      {error && (
        <div className="alert" role="alert">
          {errors[error] ?? "Sign-in didn't finish. Try again, and if it keeps happening, the server log has the reason."}
        </div>
      )}
      <SignInForm callbackUrl={callbackUrl} />
      {demoLoginEnabled && (
        <div className="demo-box">
          Local demo accounts (off in production):
          <form action={signInAsDemo}>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <PendingButton name="role" value="member" pendingLabel="Signing in…">
              Member
            </PendingButton>
            <PendingButton name="role" value="admin" pendingLabel="Signing in…">
              Admin
            </PendingButton>
          </form>
        </div>
      )}
    </>
  );
}

export default function SignInPage(props: PageProps<"/signin">) {
  return (
    <div className="wrap center-stage">
      <div className="signin-card">
        <h1>Sign in to Gatehouse</h1>
        <p>Use your Google account. You&apos;ll come straight back here afterwards.</p>
        <Suspense fallback={<span className="skeleton" style={{ width: "100%", height: 48, marginTop: 24 }} />}>
          <SignInBody searchParams={props.searchParams} />
        </Suspense>
        <p className="fine">
          This app only sees your name, email address and profile photo. It doesn&apos;t store them anywhere
          except your own session cookie.
        </p>
      </div>
    </div>
  );
}
