import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap center-stage">
      <div className="signin-card">
        <h1>No door here</h1>
        <p>There&apos;s no page at this address. It may have moved, or the link has a typo.</p>
        <Link href="/" className="btn btn-primary">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
