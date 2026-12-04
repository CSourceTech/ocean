# Minotaur by MinuteHire — Plan

## What we're building
A single-page offer site plus a student dashboard. Students sign up, pay ₹1499/year, upload a resume, get matched free courses, upload earned certificates, and the platform keeps their resume updated and sends it to 100 HR/company contacts every day (3,000/month, 36,000/year).

## User flow
```text
Landing (offer) → Sign up (Google or phone OTP)
  → Onboarding quiz (name, email, mobile, college, goal role — playful steps)
  → Pay ₹1499
  → Upload resume (PDF / DOC / DOCX / TXT)
  → AI reads resume → skills, domain, level, target job family
  → Recommended free courses (links out to provider)
  → Upload certificate/badge → resume auto-updated (new PDF version)
  → Daily outreach: resume emailed to 100 contacts
```

## Pages
1. Landing — hero "Get enrolled", the 50–120 vs 100/day vs 36,000/year comparison, how it works (4 steps), course partners strip, pricing card ₹1499/year, FAQ, CTA. Styled after cooperhire.io, kept close to MinuteHire's look.
2. Sign in / sign up — Google button + phone number with OTP.
3. Onboarding — 4–5 playful one-question cards with progress bar and goal picker.
4. Dashboard — resume status, extracted skills, recommended courses (filter by category, mark started/completed), certificate uploads, resume versions, outreach log (sent today, total, per company).
5. Admin panel — upload/manage HR & company email list (CSV), course bank manager, students list, payments, outreach stats and pause switch.

## Daily outreach rule
- Each student gets up to 100 contacts per day.
- If their resume changed since the last send: send the new version to contacts already reached, then continue to new ones.
- If not changed: send only to contacts never sent to before.
- Never send the same version to the same contact twice; respect opt-outs/bounces.

## Course data bank
- Seed with your 160 verified courses (32 categories, 20 platforms).
- Expand to 1,000–5,000+ free courses using the job taxonomy you shared (job family → domain → profile → specialization) from freeCodeCamp, Kaggle Learn, HubSpot Academy, Google Skillshop, Microsoft Learn, Cisco NetAcad, Alison, Coursera/edX audit, Great Learning, Simplilearn SkillUp, Salesforce Trailhead, AWS Skill Builder, etc.
- Each course tagged with job families, skills, level, free-certificate status and last-checked date.
- Matching: AI compares resume skills + goal to course tags (meaning-based search), ranks and explains "why this course". Not limited to the bank — the AI can suggest gaps and we add verified new courses.

## Important decisions needing your input
- Email sending: Lovable's built-in email is only for one-to-one app emails (receipts, notices), not for sending resumes to thousands of HRs. "No third-party tool" means sending through your own mailbox/domain (SMTP, e.g. Google Workspace or Zoho Mail). Gmail limits ~2,000/day per mailbox, so 100/day × many students needs several sending mailboxes and a warmed-up domain. You'll need to give SMTP credentials.
- Phone OTP: needs an SMS provider (e.g. Twilio / MSG91) account — this is unavoidable for OTP.
- Payments in ₹: we'll check which built-in provider fits an Indian seller; Razorpay would need your own keys.
- HR/company list: you upload it via the admin panel (CSV: name, email, company, industry, location).

## Technical details
- Stack: existing TanStack Start app + Lovable Cloud (database, storage, auth, server functions, cron).
- Auth: Google OAuth + phone OTP; `profiles` table (full_name, email, mobile, college, goal); `user_roles` for admin.
- Tables: profiles, user_roles, subscriptions, resumes (file, parsed_json, version), resume_versions, skills, courses, course_tags, recommendations, certificates, hr_contacts, outreach_sends (student, contact, resume_version, status, sent_at), outreach_optouts.
- Storage buckets (private): resumes, certificates, generated-resumes.
- Parsing: PDF/DOCX text extraction server-side; AI Gateway (default model) for structured skill extraction; embeddings for course matching.
- Resume rebuild: AI merges new certificates into structured resume → render PDF.
- Daily cron job selects contacts per rule above and sends via SMTP with per-mailbox rate limits, retries and bounce logging.
- RLS: students see only their own rows; admins see all.

## Build order
1. Landing page + design system
2. Cloud, auth, onboarding, profiles
3. Resume upload + parsing + course bank seed + recommendations
4. Certificates + resume auto-update
5. Payments
6. Admin panel + contacts upload
7. Daily outreach automation
8. Expand course bank to 1,000+

## Optional ideas
- AI interview practice per target role, LinkedIn profile tips, referral discount.
