import { Loader2 } from "lucide-react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell, GoogleButton } from "@/components/auth-shell";
import { emailOk, googleSignIn } from "@/lib/auth-client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Log in — Ocean by MinuteHire" }, { name: "description", content: "Log in to Ocean by MinuteHire." }, { property: "og:title", content: "Log in — Ocean" }, { property: "og:description", content: "Log in to Ocean by MinuteHire." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/dashboard" }); }); }, [navigate]);

  async function done() { qc.clear(); await router.invalidate(); await navigate({ to: "/dashboard" }); }

  async function google() {
    setBusy(true);
    try { if (!(await googleSignIn())) await done(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Google sign-in could not finish."); }
    finally { setBusy(false); }
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (!emailOk(email) || !password) { toast.error("Enter your email and password."); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) { toast.error(error.message.includes("confirm") ? "Please verify your email first — check your inbox." : "Wrong email or password."); return; }
    await done();
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to your Ocean account."
      footer={<p>New here? <Link to="/signup" className="font-medium text-primary underline">Create an account</Link></p>}>
      <GoogleButton busy={busy} onClick={google} />
      <form className="space-y-3" onSubmit={login}>
        <Label htmlFor="email">Email address</Label>
        <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
        <div className="flex items-center justify-between"><Label htmlFor="password">Password</Label><Link to="/forgot-password" className="text-xs text-primary underline">Forgot password?</Link></div>
        <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" className="w-full" disabled={busy}>{busy ? <><Loader2 className="animate-spin" /> Please wait…</> : "Log in"}</Button>
      </form>
    </AuthShell>
  );
}
