import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Loader2, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChoiceField } from "./choice-field";
import { MENTORS } from "@/lib/plans";
import { sessionAllowance } from "@/lib/student-services";
import { studentServicesQuery } from "@/lib/services-query";
import { requestInternship, requestMentorSession } from "@/lib/student-services.functions";
export function ProMaxServices({ expiresAt }: { expiresAt: string | null }) {
  const { data } = useSuspenseQuery(studentServicesQuery);
  const qc = useQueryClient();
  const [mentor, setMentor] = useState(MENTORS[0]?.name ?? "");
  const [preferred, setPreferred] = useState("");
  const request = useServerFn(requestMentorSession), internship = useServerFn(requestInternship);
  const allowance = sessionAllowance(data.bookings, expiresAt);
  const book = useMutation({ mutationFn: () => request({ data: { mentor, preferredAt: new Date(preferred).toISOString() } }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["student-services"] }); setPreferred(""); toast.success("Session requested — your team will confirm the time"); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not request session") });
  const placement = useMutation({ mutationFn: () => internship(), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["student-services"] }); toast.success("Internship requested"); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not request internship") });
  return <section className="space-y-5 border-y py-6">
    <h2 className="font-display text-xl font-semibold">Pro Max support</h2>
    <div className="grid gap-8 md:grid-cols-2">
      <div className="min-w-0 space-y-3"><h3 className="flex items-center gap-2 font-semibold"><CalendarDays className="size-4" /> Interview prep</h3><p className="text-sm text-muted-foreground">{allowance.used}/6 completed · {allowance.reserved} reserved · {allowance.remaining} remaining this year</p>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); book.mutate(); }}><ChoiceField value={mentor} onChange={setMentor} label="Choose mentor" options={MENTORS.map((m) => ({ value: m.name, label: `${m.name} — ${m.role}` }))} /><label className="block text-sm">Preferred session time<Input aria-label="Preferred session time" type="datetime-local" required value={preferred} onChange={(e) => setPreferred(e.target.value)} /></label><Button disabled={!allowance.remaining || book.isPending || !preferred}>{book.isPending && <Loader2 className="animate-spin" />} Request session</Button></form>
        <ul className="divide-y text-sm">{data.bookings.map((b) => <li key={b.id} className="py-2"><div className="font-medium">{b.mentor} · {b.status}</div><div className="text-muted-foreground">{new Date(b.scheduled_at ?? b.preferred_at).toLocaleString("en-IN")}</div>{b.notes && <p>{b.notes}</p>}</li>)}</ul>
      </div>
      <div className="min-w-0 space-y-3"><h3 className="flex items-center gap-2 font-semibold"><Briefcase className="size-4" /> Six-month internship</h3>{data.internship ? <><p className="font-medium capitalize">{data.internship.status}</p><p className="text-sm">{data.internship.organization ?? "Placement team reviewing your request"}</p>{data.internship.starts_on && <p className="text-sm text-muted-foreground">{data.internship.starts_on} to {data.internship.ends_on}</p>}{data.internship.notes && <p className="text-sm">{data.internship.notes}</p>}{data.internship.certificate_url && <Button asChild variant="outline"><a href={data.internship.certificate_url} target="_blank" rel="noreferrer">View certificate</a></Button>}</> : <><p className="text-sm text-muted-foreground">CampaigningSource or a partner company · completion certificate</p><Button variant="outline" disabled={placement.isPending} onClick={() => placement.mutate()}>{placement.isPending && <Loader2 className="animate-spin" />} Request placement</Button></>}</div>
    </div>
  </section>;
}
