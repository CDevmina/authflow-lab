"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/roles";

export type PassUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: Role;
};

type Props =
  | { state: "guest"; swing?: boolean }
  | {
      state: "issued" | "denied";
      user: PassUser;
      signedInAt: number;
      expires: string;
      swing?: boolean;
    };

function hash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Bar widths derived from the user's id, so each person's pass looks different. */
function bars(seed: string) {
  let h = hash(seed || "guest");
  return Array.from({ length: 34 }, () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return 1 + (h % 4);
  });
}

function initials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function formatLeft(ms: number) {
  if (ms <= 0) return "Expired";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m ${String(s).padStart(2, "0")}s`;
}

function useNow(enabled: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [enabled]);
  return now;
}

export function Pass(props: Props) {
  const rig = useRef<HTMLDivElement>(null);
  const now = useNow(props.state !== "guest");

  function onMove(e: React.PointerEvent) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = rig.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${x * 14}deg`);
    el.style.setProperty("--rx", `${y * -10}deg`);
  }

  function onLeave() {
    rig.current?.style.setProperty("--ry", "0deg");
    rig.current?.style.setProperty("--rx", "0deg");
  }

  const swing = props.swing ?? false;
  const user = props.state === "guest" ? null : props.user;
  const passNo = user ? String(hash(user.id) % 1_000_000).padStart(6, "0") : "000000";

  const card = (
    <div className="pass" data-state={props.state}>
      <div className="pass-slot" aria-hidden />
      <div className="pass-band">
        <strong>Gatehouse</strong>
        <span>{user ? `Pass ${passNo}` : "Visitor"}</span>
      </div>
      <div className="pass-body">
        <div className="pass-photo">
          {user?.image ? (
            <Image src={user.image} alt="" width={96} height={112} style={{ objectFit: "cover", width: "100%", height: "100%" }} />
          ) : user ? (
            initials(user.name)
          ) : null}
        </div>
        <div className="pass-name">{user ? (user.name ?? "Signed-in user") : "No pass issued"}</div>
        <div className="pass-email">{user ? user.email : "Sign in with Google to get one."}</div>

        {props.state !== "guest" && (
          <dl className="pass-fields">
            <div>
              <dt>Signed in</dt>
              <dd>
                {now === null
                  ? "…"
                  : new Date(props.signedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </dd>
            </div>
            <div>
              <dt>Session ends in</dt>
              <dd>{now === null ? "…" : formatLeft(Date.parse(props.expires) - now)}</dd>
            </div>
            <div>
              <dt>Provider</dt>
              <dd>Google</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{props.user.role === "admin" ? "Admin" : "Member"}</dd>
            </div>
          </dl>
        )}

        <div className="pass-barcode" aria-hidden>
          {bars(user?.id ?? "").map((w, i) => (
            <i key={i} style={{ width: w * 2, opacity: i % 5 === 0 ? 0.55 : 1 }} />
          ))}
        </div>
      </div>

      {props.state === "issued" && (
        <div className={`stamp stamp-${props.user.role}`} aria-hidden>
          {props.user.role}
        </div>
      )}
      {props.state === "denied" && (
        <div className="stamp stamp-denied" aria-hidden>
          Denied
        </div>
      )}
    </div>
  );

  return (
    <div
      ref={rig}
      className="pass-rig"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      role="img"
      aria-label={
        user
          ? `Access pass for ${user.name ?? user.email}, role ${user.role}${props.state === "denied" ? ", access denied" : ""}`
          : "Blank visitor pass. Sign in to get one."
      }
    >
      {swing && (
        <>
          <div className="pass-strap" aria-hidden />
          <div className="pass-clip" aria-hidden />
        </>
      )}
      <div className={swing ? "pass-swing" : undefined}>{card}</div>
    </div>
  );
}
