import { GmailConnect } from "@/components/gmail-connect";
import { createFileRoute, Link, redirect, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Award, CheckCircle2, Circle, ExternalLink, FileText, Loader2, LogOut, Mail, PauseCircle, PlayCircle, RefreshCw, Sparkles, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { addCertificate, analyzeResume, calculateAtsScore, refreshRecommendations, setCourseStatus } from "@/lib/minotaur.functions";
import { type CourseStatus } from "@/lib/document-rules";
import { ResumeViewer } from "@/components/resume-viewer";
import { dashboardQuery } from "@/lib/dashboard-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/brand";
import { PLANS, MENTORS, hasAts, hasMentorship } from "@/lib/plans";
import { studentServicesQuery } from "@/lib/services-query";
import { ProMaxServices } from "@/components/pro-max-services";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Ocean" }, { name: "description", content: "Your resume, courses and outreach." }, { property: "og:title", content: "Dashboard — Ocean" }, { property: "og:description", content: "Your resume, courses and outreach." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: async ({ context }) => {
    const d = await context.queryClient.ensureQueryData(dashboardQuery);
    if (!d.profile?.onboarded) throw redirect({ to: "/onboarding" });
    if (d.planActive && hasMentorship(d.plan)) await context.queryClient.ensureQueryData(studentServicesQuery);
  },
  errorComponent: ({ error }: ErrorComponentProps) => <div className="p-10 text-center">{error instanceof Error ? error.message : "Something went wrong"}</div>,
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
  component: Dashboard,
});

const ACCEPT = ".pdf,.docx,.txt";
const progressOptions = [
  { status: "recommended", label: "Active", icon: Circle },
  { status: "started", label: "In progress", icon: PlayCircle },
  { status: "inactive", label: "Inactive", icon: PauseCircle },
  { status: "completed", label: "Done", icon: CheckCircle2 },
] as const;

function Dashboard() {
  const { data } = useSuspenseQuery(dashboardQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const analyze = useServerFn(analyzeResume);
  const setStatus = useServerFn(setCourseStatus);
  const refresh = useServerFn(refreshRecommendations);
  const calculateAts = useServerFn(calculateAtsScore);
  const [viewResume, setViewResume] = useState(false);
  const [certFor, setCertFor] = useState<{ courseId: string | null; title: string; issuer: string } | null>(null);
  const uid = data.profile?.id ?? "";

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!uid || file.size > 10 * 1024 * 1024) throw new Error("Choose a resume smaller than 10 MB.");
      const path = `${uid}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("resumes").upload(path, file);
      if (error) throw error;
      return analyze({ data: { path, fileName: file.name } });
    },
    onSuccess: (result) => { if (result.warning) toast.warning(result.warning); else toast.success("Resume saved — your courses are ready!"); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });
  const status = useMutation({ mutationFn: (v: { id: string; status: CourseStatus }) => setStatus({ data: v }), onSuccess: () => qc.invalidateQueries({ queryKey: ["dashboard"] }), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save progress") });
  const matching = useMutation({ mutationFn: () => refresh(), onSuccess: () => { qc.invalidateQueries({ queryKey: ["dashboard"] }); toast.success("Courses refreshed"); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not refresh courses") });
  const scoring = useMutation({ mutationFn: () => calculateAts(), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["dashboard"] }); toast.success("Your ATS score is ready"); }, onError: () => toast.error("ATS scoring could not finish. Please try again.") });

  async function signOut() {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); navigate({ to: "/auth", replace: true });
  }

  const parsed = data.resume?.parsed;
  const active = data.planActive;
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo />
          <div className="flex items-center gap-2">
            {data.isAdmin && <Button asChild variant="outline" size="sm"><Link to="/admin">Admin</Link></Button>}
            <Button variant="ghost" size="sm" onClick={signOut}><LogOut /> Sign out</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Hey {data.profile?.full_name?.split(" ")[0] ?? "there"} 👋</h1>
          <p className="text-muted-foreground">Goal: {data.profile?.goal} · {data.profile?.college}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Stat icon={Mail} label="Companies reached" value={data.totalSent.toLocaleString("en-IN")} />
          <Stat icon={Award} label="Certificates earned" value={String(data.certificates.length)} />
          <Stat icon={FileText} label="Resume version" value={data.resume ? `v${data.resume.version}` : "—"} />
        </div>

        {active && <GmailConnect required />}

        {active && (
          <section className="rounded-2xl border bg-card p-6">
            <div className="flex flex-wrap items-center gap-3"><Badge>{PLANS[data.plan].name} plan</Badge><span className="text-sm text-muted-foreground">{PLANS[data.plan].daily} applications daily{data.subscription?.expires_at ? ` · active until ${new Date(data.subscription.expires_at).toLocaleDateString("en-IN")}` : ""}</span></div>
            {hasAts(data.plan) && data.resume && (
              <div className="mt-4">
                <div className="font-semibold">ATS score: {data.resume.ats_score ?? "—"}{data.resume.ats_score != null && "/100"}</div>
                {data.resume.ats_score == null && <div className="mt-2"><Button variant="outline" size="sm" disabled={scoring.isPending || upload.isPending} onClick={() => scoring.mutate()}>{scoring.isPending ? <><Loader2 className="animate-spin" /> Scoring resume…</> : <><Sparkles /> Calculate ATS score</>}</Button></div>}
                {Array.isArray(data.resume.ats_tips) && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{(data.resume.ats_tips as string[]).map((t) => <li key={t}>{t}</li>)}</ul>}
              </div>
            )}
            {hasMentorship(data.plan) && (
              <div className="mt-4 text-sm"><div className="font-semibold">Pro Max extras</div><p className="text-muted-foreground">6 interview prep sessions this year with {MENTORS.map((m) => `${m.name} (${m.role})`).join(", ")}, plus a 6-month internship with certificate at CampaigningSource or a partner company. Our team will contact you to schedule.</p></div>
            )}
          </section>
        )}

        {!active && (
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/30 bg-secondary p-6 sm:flex-row sm:items-center">
            <div><div className="font-display text-lg font-semibold">Activate a plan — Lite, Pro or Pro Max</div><p className="text-sm text-muted-foreground">Your resume starts reaching 30–100 companies a day as soon as your plan is active.</p></div>
            <Button disabled>Payment coming soon</Button>
          </div>
        )}

        <section className="border-y py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0"><h2 className="font-display text-xl font-semibold">Your resume</h2>
              <p className="truncate text-sm text-muted-foreground">{data.resume ? `${data.resume.file_name} · updated ${new Date(data.resume.updated_at).toLocaleDateString("en-IN")}` : "Upload a PDF or Word file to get started"}</p></div>
            <div className="flex gap-2">
              {data.versions.length > 0 && <Button variant="outline" onClick={() => setViewResume(true)}><FileText /> View resume</Button>}
              <Button onClick={() => fileRef.current?.click()} disabled={upload.isPending || !active}>{upload.isPending ? <><Loader2 className="animate-spin" /> Analysing…</> : <><Upload /> {data.resume ? "Replace" : "Upload resume"}</>}</Button>
            </div>
            <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ""; }} />
          </div>
          {parsed && (
            <div className="mt-5 space-y-3">
              <div className="flex flex-wrap gap-2 text-sm"><Badge>{parsed.track}</Badge><Badge variant="secondary">{parsed.job_family}</Badge><Badge variant="secondary">{parsed.level}</Badge>{parsed.target_roles.slice(0, 3).map((r) => <Badge key={r} variant="outline">{r}</Badge>)}</div>
              <div className="flex flex-wrap gap-1.5">{parsed.skills.slice(0, 24).map((s) => <span key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs">{s}</span>)}</div>
            </div>
          )}
        </section>

        {!active && <GmailConnect />}
        {active && hasMentorship(data.plan) && <ProMaxServices expiresAt={data.subscription?.expires_at ?? null} />}
        <section className="py-2">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Sparkles className="h-5 w-5 text-primary" /> Top courses for your resume</h2>
            <Button variant="outline" size="sm" disabled={!data.resume || !active || matching.isPending} onClick={() => matching.mutate()}>{matching.isPending ? <><Loader2 className="animate-spin" /> Searching the web…</> : <><RefreshCw /> Find top 10 courses</>}</Button></div>
          {data.recommendations.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">{data.resume ? "No reviewed courses matched yet." : "Upload your resume and we'll pick courses for you."}</p> : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {data.recommendations.map((r) => r.course && (
                <div key={r.id} className="flex min-w-0 flex-col rounded-lg border bg-card p-5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <div className="min-w-0"><div className="font-semibold">{r.course.title}</div><div className="text-sm text-muted-foreground">{r.course.provider} · {r.course.category}</div></div>
                    {r.status === "completed" ? <Badge className="h-fit bg-accent text-accent-foreground"><CheckCircle2 /> Done</Badge> : null}
                  </div>
                  {r.reason && <p className="mt-3 text-sm">{r.reason}</p>}
                  <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label={`Progress for ${r.course.title}`}>
                    {progressOptions.map(({ status: value, label, icon: Icon }) => <Button key={value} size="sm" variant={r.status === value ? "secondary" : "ghost"} aria-pressed={r.status === value} disabled={status.isPending || data.certificates.some((c) => c.course_id === r.course?.id)} onClick={() => status.mutate({ id: r.id, status: value })}><Icon /> {label}</Button>)}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    {r.course.available ? <Button asChild size="sm"><a href={r.course.url} target="_blank" rel="noreferrer">Open course <ExternalLink /></a></Button> : <span className="text-sm text-muted-foreground">Course link under review</span>}
                    {r.status === "completed" && !data.certificates.some((c) => c.course_id === r.course?.id) && <Button size="sm" variant="outline" onClick={() => { if (r.course) setCertFor({ courseId: r.course.id, title: r.course.title, issuer: r.course.provider }); }}><Upload /> Upload certificate</Button>}
                  </div>
                  {r.course.available && <p className="mt-3 text-xs text-muted-foreground">{r.course.cert_status} · Checked {r.course.checked_at ? new Date(r.course.checked_at).toLocaleDateString("en-IN") : ""}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        {data.certificates.length > 0 && (
          <section className="border-t py-6"><h2 className="font-display text-xl font-semibold">Your certificates</h2>
            <ul className="mt-4 divide-y">{data.certificates.map((c) => <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span>{c.title}{c.issuer ? ` — ${c.issuer}` : ""}<span className="ml-2 text-xs text-muted-foreground">{c.review_status === "checked" ? "Content checked" : "Uploaded before checks"}</span></span><span className="text-muted-foreground">{new Date(c.created_at).toLocaleDateString("en-IN")}</span></li>)}</ul>
          </section>
        )}
      </main>
      {certFor && <CertDialog uid={uid} initial={certFor} hasResume={!!data.resume} onClose={() => setCertFor(null)} />}
      {viewResume && <ResumeViewer versions={data.versions} onClose={() => setViewResume(false)} />}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return <div className="rounded-2xl border bg-card p-5"><Icon className="h-5 w-5 text-primary" /><div className="mt-3 font-display text-3xl font-bold">{value}</div><div className="text-sm text-muted-foreground">{label}</div></div>;
}

function CertDialog({ uid, initial, hasResume, onClose }: { uid: string; initial: { courseId: string | null; title: string; issuer: string }; hasResume: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const add = useServerFn(addCertificate);
  const [title, setTitle] = useState(initial.title);
  const [issuer, setIssuer] = useState(initial.issuer);
  const [file, setFile] = useState<File | null>(null);
  const m = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Choose your certificate file");
      if (!uid || file.size > 10 * 1024 * 1024) throw new Error("Choose a certificate smaller than 10 MB.");
      const path = `${uid}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("certificates").upload(path, file);
      if (error) throw error;
      return add({ data: { path, title, issuer, courseId: initial.courseId } });
    },
    onSuccess: (r) => { if (r.warning) toast.warning(r.warning); else toast.success(r.updated ? "Certificate added — your resume was updated!" : "Certificate saved"); qc.invalidateQueries({ queryKey: ["dashboard"] }); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Upload your certificate 🏅</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input aria-label="Certificate name" value={title} readOnly={!!initial.courseId} onChange={(e) => setTitle(e.target.value)} placeholder="Certificate name" />
          <Input aria-label="Certificate issuer" value={issuer} readOnly={!!initial.courseId} onChange={(e) => setIssuer(e.target.value)} placeholder="Issued by (e.g. Google)" />
          <Input aria-label="Certificate file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" disabled={m.isPending} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <p className="text-xs text-muted-foreground">The recipient, course, issuer and duplicates are checked. Issuer authenticity is not guaranteed.</p>
          {!hasResume && <p className="text-sm text-muted-foreground">Upload your resume first so we can add this to it.</p>}
          <Button className="w-full" disabled={m.isPending || title.trim().length < 2 || issuer.trim().length < 2 || !file || !hasResume} onClick={() => m.mutate()}>{m.isPending ? <><Loader2 className="animate-spin" /> Checking certificate…</> : "Save certificate"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
