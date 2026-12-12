import type { Metadata } from "next";
import { Suspense } from "react";
import { adminEmails } from "@/lib/roles";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Admin room" };

function mask(email: string) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(1, name.length - 2))}@${domain}`;
}

async function Admin() {
  const session = await requireRole("admin", "/admin");
  const admins = adminEmails();
  return (
    <>
      <div className="wrap page-head">
        <h1>Admin room</h1>
        <p>
          You&apos;re in because {session.user.email} is on the admin list. Members who open this page get a 403
          instead.
        </p>
      </div>
      <div className="wrap" style={{ paddingBottom: 80 }}>
        <div className="panels" style={{ maxWidth: 720 }}>
          <section className="panel" aria-labelledby="admins-h">
            <h2 id="admins-h">Who has admin</h2>
            <p>Set by the ADMIN_EMAILS environment variable. Changes apply on the next request, no sign-out needed.</p>
            <table className="access">
              <tbody>
                {admins.map((e) => (
                  <tr key={e}>
                    <td>{e === session.user.email?.toLowerCase() ? e : mask(e)}</td>
                    <td>
                      <span className="verdict verdict-ok">Admin</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="panel" aria-labelledby="how-h">
            <h2 id="how-h">How this page is guarded</h2>
            <p>
              The proxy turns away anyone without a session. Then the page calls <code>requireRole(&quot;admin&quot;)</code>,
              which reads the role from the session on the server and calls <code>forbidden()</code> if it doesn&apos;t
              match. Hiding the link isn&apos;t what keeps people out; the server check is.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="wrap page-head"><span className="skeleton" style={{ width: 320, height: 48 }} /></div>}>
      <Admin />
    </Suspense>
  );
}
