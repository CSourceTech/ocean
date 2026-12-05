import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, Building2, CheckCircle2, FileText, Mail, Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { OceanWaves, SiteHeader } from "@/components/brand";
import { PLANS, MENTORS, type PlanId } from "@/lib/plans";

const bubbles = [8, 18, 31, 47, 62, 74, 86, 93];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ocean by MinuteHire — Get your resume to 36,000 companies a year" },
      { name: "description", content: "Lite, Pro and Pro Max plans: your resume reaches up to 100 companies every day, plus free course recommendations that keep it industry-ready." },
      { property: "og:title", content: "Ocean by MinuteHire" },
      { property: "og:description", content: "100 companies daily. 3,000 monthly. 36,000 a year." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  { icon: Upload, title: "Upload your resume", text: "PDF or Word — our AI reads your skills, experience and goals in seconds." },
  { icon: Sparkles, title: "Get free courses", text: "Hand-picked free courses with free certificates that fill your skill gaps." },
  { icon: Award, title: "Add certificates", text: "Upload each badge you earn and your resume updates itself automatically." },
  { icon: Mail, title: "Reach 100 companies daily", text: "Your latest resume goes to 100 HRs and companies every single day." },
];

const faqs: [string, string][] = [
  ["What do the plans include?", "Lite sends your resume to 30 companies a day with course recommendations. Pro sends to 70 a day with ATS scoring and personalized emails to matching companies. Pro Max sends to 100 a day and adds 6 mentor interview sessions plus a 6-month internship."],
  ["Are the courses really free?", "We look for free courses and show on each one whether its certificate is free or still unconfirmed."],
  ["Which resume formats work?", "PDF, DOCX and plain text. Save older DOC files as PDF or DOCX before uploading."],
  ["Is it only for tech students?", "No — developers, sales, marketing, finance, design, healthcare, operations and more. We match courses to your path."],
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <div className="relative overflow-hidden">
      <SiteHeader />

      <section className="relative mx-auto max-w-6xl px-5 pb-44 pt-10 text-center md:pt-16">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-accent" /> Plans from ₹1,999 a year
        </span>
        <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-bold leading-tight tracking-tight text-foreground md:text-6xl">
          Your college shows you to <span className="text-muted-foreground line-through decoration-2">50–120 companies</span>.
          <br />We show you to <span className="bg-hero bg-clip-text text-transparent">36,000.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Ocean sends your resume to 100 companies every day, recommends free certifications to level you up, and keeps your resume updated automatically.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="h-12 px-7 text-base shadow-elegant"><Link to="/signup">Get enrolled <ArrowRight /></Link></Button>
          <span className="text-sm text-muted-foreground">Sign up with Google or email</span>
        </div>

        <div className="mx-auto mt-14 grid max-w-4xl gap-4 sm:grid-cols-3">
          {[["100", "companies daily"], ["3,000", "companies monthly"], ["36,000", "companies a year"]].map(([n, l]) => (
            <div key={l} className="rounded-2xl border bg-card p-6 text-left shadow-sm">
              <div className="font-display text-4xl font-bold text-primary">{n}</div>
              <div className="mt-1 text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
      </section>
        {bubbles.map((left, i) => <span key={left} aria-hidden="true" className="pointer-events-none absolute bottom-10 h-3 w-3 rounded-full border border-primary/40 animate-bubble" style={{ left: `${left}%`, animationDelay: `${i * 1.1}s` }} />)}
        <OceanWaves />
      </div>

      <section className="bg-ink py-20 text-ink-foreground">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-display text-3xl font-bold md:text-4xl">How it works</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-ink-foreground/10 bg-ink-foreground/5 p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground"><s.icon className="h-5 w-5" /></span>
                  <span className="text-sm opacity-60">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm opacity-75">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-bold md:text-4xl">Free courses from the platforms recruiters trust</h2>
            <p className="mt-4 text-muted-foreground">We search the internet for the 10 courses that will strengthen your resume most for your goal, and check every link opens before you see it.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["freeCodeCamp", "Harvard CS50", "HubSpot Academy", "Kaggle", "Cisco NetAcad", "PMI KICKOFF", "OpenLearn"].map((p) => (
                <span key={p} className="rounded-full border bg-card px-3 py-1 text-sm">{p}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="plans" className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="text-center font-display text-3xl font-bold md:text-4xl">Pick your plan</h2>
        <p className="mt-3 text-center text-muted-foreground">Yearly plans. Upgrade anytime.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {(Object.keys(PLANS) as PlanId[]).map((id) => { const p = PLANS[id]; const hot = id === "pro"; return (
            <div key={id} className={`flex flex-col rounded-3xl border bg-card p-7 ${hot ? "border-primary shadow-elegant" : ""}`}>
              <div className="flex items-center justify-between"><div className="font-display text-xl font-semibold">{p.name}</div>{hot && <span className="rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">Most popular</span>}</div>
              <div className="mt-3 flex items-end gap-2"><span className="font-display text-4xl font-bold">₹{p.price.toLocaleString("en-IN")}</span><span className="pb-1 text-muted-foreground line-through">₹{p.mrp.toLocaleString("en-IN")}</span><span className="pb-1 text-muted-foreground">/ year</span></div>
              <div className="mt-1 text-sm text-muted-foreground">{p.daily} companies daily · {(p.daily * 30).toLocaleString("en-IN")} a month</div>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {p.features.map((f) => <li key={f} className="flex gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />{f}</li>)}
              </ul>
              {id === "pro_max" && <p className="mt-4 text-xs text-muted-foreground">Mentors: {MENTORS.map((m) => `${m.name} (${m.role})`).join(", ")}</p>}
              <Button asChild size="lg" variant={hot ? "default" : "outline"} className="mt-6 w-full"><Link to="/signup">Choose {p.name}</Link></Button>
            </div>
          ); })}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-24">
        <h2 className="text-center font-display text-3xl font-bold">Questions</h2>
        <Accordion type="single" collapsible className="mt-8">
          {faqs.map(([q, a]) => (
            <AccordionItem key={q} value={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>
          ))}
        </Accordion>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        <div className="flex items-center justify-center gap-2"><Building2 className="h-4 w-4" /><FileText className="h-4 w-4" /> Ocean is a program by <a className="underline" href="https://www.minutehire.com/">MinuteHire</a></div>
        <div className="mt-3"><Link to="/privacy" className="underline">Privacy Policy</Link><span className="mx-3">·</span><Link to="/terms" className="underline">Terms of Service</Link></div>
      </footer>
    </div>
  );
}
