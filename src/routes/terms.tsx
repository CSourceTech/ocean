import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Ocean by MinuteHire" },
      { name: "description", content: "The terms for using Ocean by MinuteHire." },
      { property: "og:title", content: "Terms of Service — Ocean by MinuteHire" },
      { property: "og:description", content: "The terms for using Ocean by MinuteHire." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="5 December 2026">
      <p>These terms govern your use of Ocean, a program by MinuteHire. By creating an account you agree to them.</p>

      <h2>The service</h2>
      <p>Ocean analyses your resume, recommends free courses, updates your resume with certificates you earn and sends your applications to companies and HR contacts from your own connected Gmail account. Features and daily sending limits depend on your plan (Lite, Pro or Pro Max).</p>

      <h2>Your account</h2>
      <ul>
        <li>Give accurate details and keep your password safe.</li>
        <li>Upload only resumes and certificates that are your own and truthful.</li>
        <li>You are responsible for emails sent from your connected Gmail account through Ocean.</li>
      </ul>

      <h2>Plans and payment</h2>
      <p>Plans are yearly and are active until their expiry date. Prices are shown on our home page. Features stop when a plan expires.</p>

      <h2>No guarantee of results</h2>
      <p>We help you reach more companies, but we do not guarantee interviews, job offers or responses. Courses are provided by third-party platforms under their own terms; we do not control their content or availability.</p>

      <h2>Acceptable use</h2>
      <p>Do not misuse the service, upload false or harmful content, try to access other users' data, or interfere with the site. We may suspend accounts that break these terms.</p>

      <h2>Mentor sessions and internships</h2>
      <p>Pro Max sessions and internships are subject to mentor and partner availability and scheduling.</p>

      <h2>Privacy</h2>
      <p>Our <Link to="/privacy">Privacy Policy</Link> explains how we handle your information.</p>

      <h2>Changes and contact</h2>
      <p>We may update these terms and will change the date above when we do. Questions: contact MinuteHire through <a href="https://www.minutehire.com/" target="_blank" rel="noreferrer">minutehire.com</a>.</p>
    </LegalPage>
  );
}
