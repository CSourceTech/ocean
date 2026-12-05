import { Loader2 } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth-shell";
import { emailOk } from "@/lib/auth-client";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Forgot password — Ocean by MinuteHire" }, { name: "description", content: "Reset your Ocean password." }, { property: "og:title", content: "Forgot password — Ocean" }, { property: "og:description", content: "Reset your Ocean password." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!emailOk(email)) { toast.error("Enter a valid email address."); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
  }

  return (
    <AuthShell title="Forgot your password?" subtitle={sent ? "If an account exists for that email, a reset link is on its way." : "Enter your email and we'll send you a reset link."}
      footer={<><p>Remembered it? <Link to="/auth" className="font-medium text-primary underline">Log in</Link></p><p>New here? <Link to="/signup" className="font-medium text-primary underline">Create an account</Link></p></>}>
      {!sent && (
        <form className="mt-6 space-y-3" onSubmit={send}>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
          <Button type="submit" className="w-full" disabled={busy}>{busy ? <><Loader2 className="animate-spin" /> Please wait…</> : "Send reset link"}</Button>
        </form>
      )}
    </AuthShell>
  );
}
