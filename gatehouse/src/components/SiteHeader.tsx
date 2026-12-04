import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/get-session";

async function UserSlot() {
  const session = await getSession();
  if (!session?.user) {
    return (
      <Link href="/signin" className="btn btn-quiet" style={{ minHeight: 40 }}>
        Sign in
      </Link>
    );
  }
  const { name, image, email } = session.user;
  return (
    <Link href="/dashboard" className="user-chip" aria-label="Open your dashboard">
      {image ? (
        <Image className="avatar" src={image} alt="" width={30} height={30} />
      ) : (
        <span className="avatar" style={{ width: 30, height: 30 }}>
          {(name ?? email ?? "?").slice(0, 1).toUpperCase()}
        </span>
      )}
      {name?.split(" ")[0] ?? "Account"}
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="wrap site-header">
      <Link href="/" className="wordmark">
        <span className="wordmark-mark" aria-hidden />
        Gatehouse
      </Link>
      <nav className="site-nav" aria-label="Main">
        <Link href="/#how-it-works">How it works</Link>
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/admin">Admin</Link>
      </nav>
      <Suspense fallback={<span className="skeleton" style={{ width: 96, height: 40 }} />}>
        <UserSlot />
      </Suspense>
    </header>
  );
}
