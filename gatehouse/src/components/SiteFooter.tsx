export function SiteFooter() {
  return (
    <footer className="wrap site-footer">
      <span>Gatehouse is a working example of Google sign-in for Next.js, built with Auth.js.</span>
      <span style={{ display: "flex", gap: 20 }}>
        <a href="/privacy">Privacy</a>
        <a href="https://github.com/CDevmina/authflow-lab/tree/main/gatehouse">Source on GitHub</a>
      </span>
    </footer>
  );
}
