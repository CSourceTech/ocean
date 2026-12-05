import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Ocean by MinuteHire" },
      { name: "description", content: "How Ocean by MinuteHire collects, uses and protects your information." },
      { property: "og:title", content: "Privacy Policy — Ocean by MinuteHire" },
      { property: "og:description", content: "How Ocean by MinuteHire collects, uses and protects your information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="5 December 2026">
      <p>This policy explains how Ocean, a program by MinuteHire ("we", "us"), handles your information when you use this website and service.</p>

      <h2>Information we collect</h2>
      <ul>
        <li>Account details: your full name, email address, mobile number and college, and your password or Google sign-in.</li>
        <li>Career information you give us: your goals from onboarding, resumes, certificates and badges you upload, and course progress you mark.</li>
        <li>Plan details: your chosen plan, its status and expiry, and payment records when payments are made.</li>
        <li>Mentor session and internship requests (Pro Max).</li>
        <li>Gmail sending permission, if you choose to connect your Gmail account.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To create your account and sign you in.</li>
        <li>To analyse your resume, calculate an ATS score (on eligible plans) and recommend free courses found on the web.</li>
        <li>To update your resume when you add a verified certificate, and keep its version history.</li>
        <li>To send your resume to companies and HR contacts that match your profile, within your plan's daily limit.</li>
        <li>To manage your plan, mentor sessions and internship.</li>
      </ul>
      <p>Your resume and documents are processed by automated tools, including AI models, to produce analysis, scores and course matches. We do not sell your personal information.</p>

      <h2>Gmail and Google data</h2>
      <p>If you connect Gmail, we ask Google only for permission to send email on your behalf. We use it solely to send your application emails, with your resume attached, to matched HR contacts. We do not read, store or analyse the emails in your mailbox, and we do not use Google data for advertising or to train AI models. Our use of information received from Google APIs follows the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including its Limited Use requirements. You can disconnect at any time from your Google account permissions page.</p>
      <p>If you sign in with Google, we receive your name, email address and profile picture.</p>

      <h2>Who we share it with</h2>
      <ul>
        <li>Companies and HR contacts that receive your application emails see the email, your resume and the details in it.</li>
        <li>MinuteHire mentors and partner companies receive the details needed for sessions or internships you request.</li>
        <li>Service providers that host the app, store data, run AI analysis and search for courses process data on our behalf.</li>
      </ul>

      <h2>Storage and security</h2>
      <p>Resumes and certificates are stored in private storage that only your account and our administrators can access. We keep your information while your account is active and delete it on request, unless we must keep records such as payments.</p>

      <h2>Cookies and visitor statistics</h2>
      <p>When you sign in, your browser stores the information that keeps you signed in. Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
      <p>Our site uses Lovable's visitor analytics. It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify you. It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and the buttons and links clicked. Detailed data is kept for 90 days and daily summaries for a year. We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovable's privacy policy</a> explains how it handles it.</p>

      <h2>Your choices</h2>
      <p>You can view and update your details in your dashboard, disconnect Gmail, or ask us to delete your account and data by contacting MinuteHire through <a href="https://www.minutehire.com/" target="_blank" rel="noreferrer">minutehire.com</a>.</p>

      <h2>Changes</h2>
      <p>We may update this policy and will change the date above when we do.</p>
    </LegalPage>
  );
}
