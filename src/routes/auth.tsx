import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Logo } from "@/components/brand";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Minotaur by MinuteHire" },
      { name: "description", content: "Sign in or sign up with Google or your mobile number." },
      { property: "og:title", content: "Sign in — Minotaur" },
      { property: "og:description", content: "Join Minotaur by MinuteHire." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("+91");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/dashboard" }); });
  }, [navigate]);

  async function google() {
    setBusy(true);
    try {
      const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
      if (r.error) throw r.error;
      if (r.redirected) return;
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error("Google did not finish signing you in. Please try again.");
      queryClient.clear();
      await router.invalidate();
      await navigate({ to: "/dashboard" });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Google sign-in could not finish. Please try again."); }
    finally { setBusy(false); }
  }

  async function sendOtp() {
    if (!/^\+\d{10,15}$/.test(phone)) { toast.error("Enter your number with country code, e.g. +919876543210"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ phone });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
    toast.success("Code sent by SMS");
  }

  async function verify() {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
    setBusy(false);
    if (error) { toast.error("That code didn't work. Try again."); return; }
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-5">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 shadow-elegant">
        <Logo />
        <h1 className="mt-6 font-display text-2xl font-bold">Get enrolled</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in or create your account in seconds.</p>

        <Button type="button" disabled={busy} onClick={google} className="google-sign-in mt-6 h-11 w-full">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
          Continue with Google
        </Button>

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or use your mobile<span className="h-px flex-1 bg-border" /></div>

        {!sent ? (
          <div className="space-y-3">
            <Label htmlFor="phone">Mobile number</Label>
            <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ""))} placeholder="+919876543210" />
            <Button className="w-full" disabled={busy} onClick={sendOtp}>Send OTP</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <Label>Enter the 6-digit code sent to {phone}</Label>
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}</InputOTPGroup>
            </InputOTP>
            <Button className="w-full" disabled={busy || code.length < 6} onClick={verify}>Verify & continue</Button>
            <button className="text-sm text-muted-foreground underline" onClick={() => setSent(false)}>Change number</button>
          </div>
        )}
      </div>
    </div>
  );
}
