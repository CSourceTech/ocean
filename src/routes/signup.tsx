import { Loader2 } from "lucide-react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell, GoogleButton } from "@/components/auth-shell";
import { emailOk, googleSignIn, passwordProblem } from "@/lib/auth-client";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up — Ocean by MinuteHire" }, { name: "description", content: "Create your Ocean by MinuteHire account." }, { property: "og:title", content: "Sign up — Ocean" }, { property: "og:description", content: "Create your Ocean by MinuteHire account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function done() { qc.clear(); await router.invalidate(); await navigate({ to: "/onboarding" }); }

  async function google() {
    setBusy(true);
    try { if (!(await googleSignIn())) await done(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Google sign-in could not finish."); }
    finally { setBusy(false); }
  }

  async function signup(e: React.FormEvent) {
    e.preventDefault();
    if (!emailOk(email)) { toast.error("Enter a valid email address."); return; }
    const p = passwordProblem(password); if (p) { toast.error(p); return; }
    setBusy(true);
    const value = email.trim().toLowerCase();
    const { error } = await supabase.auth.signUp({ email: value, password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setEmail(value); setSent(true);
    toast.success("Check your email to verify your account");
  }

  async function resend() {
    const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/auth` } });
    if (error) toast.error(error.message); else toast.success("Email sent again");
  }

  return (
    <AuthShell title={sent ? "Verify your email" : "Create your account"} subtitle={sent ? `We sent a verification email to ${email}.` : "Join Ocean by MinuteHire in seconds."}
      footer={<p>Already have an account? <Link to="/auth" className="font-medium text-primary underline">Log in</Link></p>}>
      {!sent ? (
        <>
          <GoogleButton busy={busy} onClick={google} />
          <form className="space-y-3" onSubmit={signup}>
            <Label htmlFor="email">Email address</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
            <Button type="submit" className="w-full" disabled={busy}>{busy ? <><Loader2 className="animate-spin" /> Please wait…</> : "Sign up"}</Button>
          </form>
        </>
      ) : (
        <div className="mt-6 space-y-3">
          <p className="text-sm">Open the email and tap <strong>Confirm your mail</strong>. You&apos;ll be signed in automatically. Check your spam folder if you can&apos;t find it.</p>
          <div className="flex justify-between text-sm"><button type="button" className="text-muted-foreground underline" onClick={resend}>Resend email</button><button type="button" className="text-muted-foreground underline" onClick={() => setSent(false)}>Use a different email</button></div>
        </div>
      )}
    </AuthShell>
  );
}
