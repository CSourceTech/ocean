import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { completeGmailConnect, disconnectGmail, getGmailStatus, startGmailConnect } from "@/lib/gmail.functions";

function waitForOAuth(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    const cleanup = () => { window.removeEventListener("message", onMessage); window.clearInterval(poll); };
    const onMessage = (e: MessageEvent) => {
      const type = e.data?.type;
      if (e.origin !== window.location.origin || e.source !== popup || e.data?.connectorId !== "google_mail" || (type !== "appUserConnectorOAuthComplete" && type !== "appUserConnectorOAuthFailed")) return;
      cleanup();
      if (type === "appUserConnectorOAuthComplete") resolve(typeof e.data?.code === "string" ? e.data.code : null);
      else { popup.close(); reject(new Error("Gmail connection failed.")); }
    };
    window.addEventListener("message", onMessage);
    const poll = window.setInterval(() => { if (popup.closed) { cleanup(); reject(new Error("The Google window was closed before finishing.")); } }, 500);
  });
}

export function GmailConnect({ required = false }: { required?: boolean }) {
  const qc = useQueryClient();
  const status = useServerFn(getGmailStatus), start = useServerFn(startGmailConnect), complete = useServerFn(completeGmailConnect), disc = useServerFn(disconnectGmail);
  const q = useQuery({ queryKey: ["gmail-status"], queryFn: () => status() });
  const connect = useMutation({
    mutationFn: async () => {
      const popup = window.open("", "ocean-gmail", "width=600,height=720");
      if (!popup) throw new Error("Popup blocked. Allow popups and try again.");
      let code: string | null;
      try { const { authorizationUrl } = await start(); const done = waitForOAuth(popup); popup.location.href = authorizationUrl; code = await done; }
      catch (e) { popup.close(); throw e; }
      if (code) await complete({ data: { code } });
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["gmail-status"] }); toast.success("Gmail connected — HRs will get your resume from your own address"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not connect Gmail"),
  });
  const off = useMutation({ mutationFn: () => disc(), onSuccess: () => { qc.invalidateQueries({ queryKey: ["gmail-status"] }); toast.success("Gmail disconnected"); } });
  const s = q.data;
  return (
    <section className={`flex flex-wrap items-center justify-between gap-4 border-b py-6 ${required && !s?.connected ? "border-primary" : ""}`}>
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Mail className="size-5 shrink-0" /> Send from your Gmail</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {s?.connected ? "Connected. Your resume goes to HRs from your own Gmail address every day." : s?.reconnectRequired ? "Your Gmail access needs to be renewed. Sending is paused until you reconnect." : required ? "Your plan is active. Connect Gmail to start your daily applications; sending stays paused until you connect." : "Connect once so HRs receive your resume straight from your own email address."}
        </p>
      </div>
      {s?.connected
        ? <Button variant="ghost" size="sm" disabled={off.isPending} onClick={() => off.mutate()}>Disconnect</Button>
        : <Button disabled={connect.isPending || q.isLoading} onClick={() => connect.mutate()}>{connect.isPending ? <><Loader2 className="animate-spin" /> Connecting…</> : s?.reconnectRequired ? "Reconnect Gmail" : "Connect Gmail"}</Button>}
    </section>
  );
}
