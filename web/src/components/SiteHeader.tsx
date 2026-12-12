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
        <svg width="28" height="28" viewBox="0 0 64 64" aria-hidden>
          <rect x="12" y="4" width="40" height="56" rx="9" fill="var(--cobalt)" />
          <rect x="24" y="10" width="16" height="5" rx="2.5" fill="var(--fog)" />
          <circle cx="32" cy="32" r="7" fill="var(--fog)" />
          <path d="M28.6 35.5h6.8l1.8 13.5h-10.4z" fill="var(--fog)" />
        </svg>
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
