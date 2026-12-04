"use server";

import { signIn, signOut } from "@/auth";

function safeRedirect(target: FormDataEntryValue | null) {
  // Only allow same-site paths so callbackUrl can't bounce people elsewhere.
  const t = typeof target === "string" ? target : "";
  return t.startsWith("/") && !t.startsWith("//") ? t : "/dashboard";
}

export async function signInWithGoogle(formData: FormData) {
  await signIn("google", { redirectTo: safeRedirect(formData.get("callbackUrl")) });
}

export async function signInAsDemo(formData: FormData) {
  await signIn("demo", {
    role: formData.get("role"),
    redirectTo: safeRedirect(formData.get("callbackUrl")),
  });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
