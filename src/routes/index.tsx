import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, Building2, CheckCircle2, FileText, Mail, Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Logo } from "@/components/brand";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Minotaur by MinuteHire — Get your resume to 36,000 companies a year" },
      { name: "description", content: "For ₹1499/year, your resume reaches 100 companies every day, plus free course recommendations that keep it industry-ready." },
      { property: "og:title", content: "Minotaur by MinuteHire" },
      { property: "og:description", content: "100 companies daily. 3,000 monthly. 36,000 a year. ₹1499/year." },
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
  ["What do I get for ₹1499?", "A full year of daily resume outreach to 100 companies, AI course recommendations, automatic resume updates and your progress dashboard."],
  ["Are the courses really free?", "Recommended courses are checked for free learning and a free completion certificate, badge or statement of participation. Optional paid credentials are identified separately."],
  ["Which resume formats work?", "PDF, DOCX and plain text. Save older DOC files as PDF or DOCX before uploading."],
  ["Is it only for tech students?", "No — developers, sales, marketing, finance, design, healthcare, operations and more. We match courses to your path."],
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost"><Link to="/auth">Log in</Link></Button>
          <Button asChild><Link to="/auth">Get enrolled</Link></Button>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-20 pt-10 text-center md:pt-16">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-accent" /> Limited offer · ₹1499 for a full year
        </span>
        <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-bold leading-tight tracking-tight text-foreground md:text-6xl">
          Your college shows you to <span className="text-muted-foreground line-through decoration-2">50–120 companies</span>.
          <br />We show you to <span className="bg-hero bg-clip-text text-transparent">36,000.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Minotaur sends your resume to 100 companies every day, recommends free certifications to level you up, and keeps your resume updated automatically.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="h-12 px-7 text-base shadow-elegant"><Link to="/auth">Get enrolled for ₹1499 <ArrowRight /></Link></Button>
          <span className="text-sm text-muted-foreground">Sign up with Google or your mobile number</span>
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
            <p className="mt-4 text-muted-foreground">Recommendations come from reviewed course pages, matched to your resume and career goal. A course is listed only after its link and free completion credential are checked.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["freeCodeCamp", "Harvard CS50", "HubSpot Academy", "Kaggle", "Cisco NetAcad", "PMI KICKOFF", "OpenLearn"].map((p) => (
                <span key={p} className="rounded-full border bg-card px-3 py-1 text-sm">{p}</span>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border bg-card p-8 shadow-elegant">
            <div className="text-sm text-muted-foreground">Minotaur yearly plan</div>
            <div className="mt-2 flex items-end gap-2"><span className="font-display text-5xl font-bold">₹1499</span><span className="pb-2 text-muted-foreground">/ year</span></div>
            <ul className="mt-6 space-y-3">
              {["Resume sent to 100 companies every day", "AI resume analysis", "Personal free course recommendations", "Auto-updated resume with every certificate", "Live outreach dashboard"].map((f) => (
                <li key={f} className="flex gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />{f}</li>
              ))}
            </ul>
            <Button asChild size="lg" className="mt-8 w-full"><Link to="/auth">Get enrolled</Link></Button>
          </div>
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
        <div className="flex items-center justify-center gap-2"><Building2 className="h-4 w-4" /><FileText className="h-4 w-4" /> Minotaur is a program by <a className="underline" href="https://www.minutehire.com/">MinuteHire</a></div>
      </footer>
    </div>
  );
}
