import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { saveProfile } from "@/lib/minotaur.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Logo } from "@/components/brand";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Let's get you set up — Minotaur" }, { name: "description", content: "Tell us about you." }, { property: "og:title", content: "Onboarding — Minotaur" }, { property: "og:description", content: "Tell us about you." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Onboarding,
});

const goals = ["Software Developer", "Data Analyst", "Product Manager", "Sales & Business Development", "Digital Marketing", "Finance & Accounting", "UI/UX Designer", "HR & Recruitment", "Operations", "Healthcare", "Not sure yet"];

function Onboarding() {
  const navigate = useNavigate();
  const save = useServerFn(saveProfile);
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ full_name: "", email: "", mobile: "", college: "", goal: "" });
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      if (!u) return;
      setF((p) => ({ ...p, email: p.email || u.email || "", mobile: p.mobile || (u.phone ? `+${u.phone.replace(/^\+/, "")}` : ""), full_name: p.full_name || (u.user_metadata?.["full_name"] as string | undefined) || "" }));
    });
  }, []);
  const m = useMutation({ mutationFn: () => save({ data: f }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["dashboard"] }); navigate({ to: "/dashboard" }); }, onError: () => toast.error("Please check your details and try again.") });

  const cards = [
    { q: "First things first — what should we call you? 👋", el: <Input autoFocus value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} placeholder="Full name" />, ok: f.full_name.trim().length > 1 },
    { q: "Where can recruiters reach you? 📬", el: <div className="space-y-3"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="Email" /><Input type="tel" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} placeholder="Mobile number" /></div>, ok: /.+@.+\..+/.test(f.email) && f.mobile.length >= 8 },
    { q: "Which college are you rocking? 🎓", el: <Input value={f.college} onChange={(e) => setF({ ...f, college: e.target.value })} placeholder="College name" />, ok: f.college.trim().length > 1 },
    { q: "Dream big — what do you want to become? 🚀", el: <div className="flex flex-wrap gap-2">{goals.map((g) => <button key={g} type="button" onClick={() => setF({ ...f, goal: g })} className={`rounded-full border px-4 py-2 text-sm transition ${f.goal === g ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary"}`}>{g}</button>)}</div>, ok: !!f.goal },
  ];
  const card = cards[step]!;
  return (
    <div className="grid min-h-screen place-items-center bg-background px-5">
      <div className="w-full max-w-lg">
        <Logo />
        <Progress value={((step + 1) / cards.length) * 100} className="mt-6" />
        <div className="mt-6 rounded-3xl border bg-card p-8 shadow-elegant">
          <div className="text-sm text-muted-foreground">Step {step + 1} of {cards.length}</div>
          <h1 className="mt-2 font-display text-2xl font-bold">{card.q}</h1>
          <div className="mt-6">{card.el}</div>
          <div className="mt-8 flex justify-between">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
            {step < cards.length - 1
              ? <Button disabled={!card.ok} onClick={() => setStep(step + 1)}>Next</Button>
              : <Button disabled={!card.ok || m.isPending} onClick={() => m.mutate()}>{m.isPending ? "Saving…" : "Let's go"}</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}
