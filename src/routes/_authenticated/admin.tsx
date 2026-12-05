import { Loader2 } from "lucide-react";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { importContacts, runOutreachNow } from "@/lib/minotaur.functions";
import { adminQuery } from "@/lib/dashboard-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/brand";
import { useState } from "react";
import { adminOperationsQuery } from "@/lib/services-query";
import { updateContactTracks } from "@/lib/admin-operations.functions";
import { AdminOperations } from "@/components/admin-operations";
import { ChoiceField } from "@/components/choice-field";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Ocean" }, { name: "description", content: "Manage contacts and students." }, { property: "og:title", content: "Admin — Ocean" }, { property: "og:description", content: "Admin panel" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(adminQuery); await context.queryClient.ensureQueryData(adminOperationsQuery); },
  errorComponent: ({ error }: ErrorComponentProps) => <div className="p-10 text-center">{error instanceof Error ? error.message : "Something went wrong"}</div>,
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
  component: Admin,
});

function parseCsv(text: string) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const head = (lines.shift() ?? "").split(",").map((h) => h.trim().toLowerCase());
  return lines.map((l) => {
    const cells = l.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const get = (k: string) => { const i = head.indexOf(k); return i >= 0 ? cells[i] : undefined; };
    return { email: get("email") ?? "", name: get("name"), company: get("company"), industry: get("industry"), location: get("location"), track: ((t) => t === "technical" || t === "non-technical" || t === "any" ? t : undefined)(get("track")?.toLowerCase()) };
  }).filter((r) => /.+@.+\..+/.test(r.email));
}

function Admin() {
  const { data } = useSuspenseQuery(adminQuery);
  const qc = useQueryClient();
  const imp = useServerFn(importContacts);
  const run = useServerFn(runOutreachNow);
  const trackUpdate = useServerFn(updateContactTracks);
  const { data: operations } = useSuspenseQuery(adminOperationsQuery);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [track, setTrack] = useState("technical");
  const visibleContacts = data.contacts.filter((c) => `${c.email} ${c.company ?? ""} ${c.name ?? ""}`.toLowerCase().includes(filter.toLowerCase()));
  const tagging = useMutation({ mutationFn: () => trackUpdate({ data: { ids: selected, track: track as "technical" | "non-technical" | "any" } }), onSuccess: async (r) => { setSelected([]); await Promise.all([qc.invalidateQueries({ queryKey: ["admin"] }), qc.invalidateQueries({ queryKey: ["admin-operations"] })]); toast.success(`${r.updated} contacts tagged`); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not tag contacts") });
  const send = useMutation({
    mutationFn: () => run(),
    onSuccess: (r) => { toast.success(r.note ?? `Sent ${r.sent}, failed ${r.failed}, newly queued ${r.queued}`); qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Outreach run failed"),
  });
  const m = useMutation({
    mutationFn: async (file: File) => {
      const rows = parseCsv(await file.text()).map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined && v !== "")) as { email: string });
      return imp({ data: { rows } });
    },
    onSuccess: (r) => { toast.success(`${r.imported} contacts processed`); qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: () => toast.error("Import failed — check the CSV format"),
  });
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><Logo /><Button asChild variant="ghost" size="sm"><Link to="/dashboard">Back to dashboard</Link></Button></div></header>
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        <h1 className="font-display text-3xl font-bold">Admin</h1>
        <div className="grid gap-4 md:grid-cols-4">
          {[["HR / company contacts", data.contactCount], ["Students", data.students.length], ["Resumes sent", data.totalSends], ["Courses in bank", data.courseCount]].map(([l, v]) => (
            <div key={String(l)} className="rounded-2xl border bg-card p-5"><div className="font-display text-3xl font-bold">{Number(v).toLocaleString("en-IN")}</div><div className="text-sm text-muted-foreground">{l}</div></div>
          ))}
        </div>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-6">
          <div className="min-w-0"><h2 className="font-display text-xl font-semibold">Resume outreach</h2><p className="mt-1 text-sm text-muted-foreground">Every 30 minutes · individual daily plan quotas · student's own connected Gmail. Test mode: jatinsharma4work@gmail.com only, up to 3 per student per run. Untagged contacts are excluded from Pro / Pro Max.</p></div>
          <Button disabled={send.isPending} onClick={() => send.mutate()}>{send.isPending ? <><Loader2 className="animate-spin" /> Sending…</> : "Run outreach now"}</Button>
        </section>
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="font-display text-xl font-semibold">Import HR & company emails</h2>
          <p className="mt-1 text-sm text-muted-foreground">CSV: email, name, company, industry, location, track (technical / non-technical / any). Existing contacts are updated by email. {operations.untagged} contacts await track review.</p>
          <Input className="mt-4 max-w-sm" type="file" accept=".csv" disabled={m.isPending} onChange={(e) => { const f = e.target.files?.[0]; if (f) m.mutate(f); e.target.value = ""; }} />
          <div className="mt-4 flex flex-wrap gap-3"><Input aria-label="Search contacts" placeholder="Search company or email" className="max-w-sm" value={filter} onChange={(e) => setFilter(e.target.value)} /><div className="w-48"><ChoiceField value={track} onChange={setTrack} label="Contact track" options={[{ value: "technical", label: "Technical" }, { value: "non-technical", label: "Non-technical" }, { value: "any", label: "Both tracks" }]} /></div><Button variant="outline" disabled={!selected.length || tagging.isPending} onClick={() => tagging.mutate()}>Tag selected ({selected.length})</Button></div>
          <div className="mt-6 max-h-96 overflow-auto rounded-lg border">
            <table className="w-full text-sm"><thead className="bg-muted text-left"><tr><th className="p-2"><Checkbox aria-label="Select visible contacts" checked={visibleContacts.length > 0 && visibleContacts.every((c) => selected.includes(c.id))} onCheckedChange={(v) => setSelected(v ? visibleContacts.map((c) => c.id) : [])} /></th><th className="p-2">Email</th><th className="p-2">Name</th><th className="p-2">Company</th><th className="p-2">Track</th></tr></thead>
              <tbody>{visibleContacts.map((c) => <tr key={c.id} className="border-t"><td className="p-2"><Checkbox aria-label={`Select ${c.email}`} checked={selected.includes(c.id)} onCheckedChange={(v) => setSelected((ids) => v ? [...ids, c.id] : ids.filter((id) => id !== c.id))} /></td><td className="p-2">{c.email}</td><td className="p-2">{c.name}</td><td className="p-2">{c.company}</td><td className="p-2">{c.track ?? "Needs review"}</td></tr>)}</tbody></table>
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="font-display text-xl font-semibold">Students</h2>
          <div className="mt-4 max-h-96 overflow-auto rounded-lg border">
            <table className="w-full text-sm"><thead className="bg-muted text-left"><tr><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">College</th><th className="p-2">Goal</th></tr></thead>
              <tbody>{data.students.map((s) => <tr key={s.id} className="border-t"><td className="p-2">{s.full_name}</td><td className="p-2">{s.email}</td><td className="p-2">{s.college}</td><td className="p-2">{s.goal}</td></tr>)}</tbody></table>
          </div>
        </section>
        <AdminOperations students={data.students} />
      </main>
    </div>
  );
}
