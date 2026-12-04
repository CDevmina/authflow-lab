import { GoogleButton } from "@/components/GoogleButton";
import { signInWithGoogle } from "@/components/actions";

export function SignInForm({ callbackUrl = "/dashboard", label }: { callbackUrl?: string; label?: string }) {
  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <GoogleButton label={label} />
    </form>
  );
}
