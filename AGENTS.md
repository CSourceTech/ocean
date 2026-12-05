<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Minotaur rules
- Course matching: live web search (Firecrawl) + AI pick the top 10 course pages per resume, links checked at fetch time, saved as courses with verification_status "web" (`src/lib/course-search.server.ts`). Why: owner wants current internet courses, not the uploaded bank.
- Daily outreach selection lives in `src/lib/outreach.ts` (`pickContacts`, tested); the cron route only queues rows. Why: keep the sending rule testable and separate from the mail transport.
- Outreach uses a database run lease, per-student batches and India-day sent/test-sent counts; uncertain sends remain held for review. Why: repeated scheduled runs must not duplicate mail or exceed plan quotas.
- Pro/Pro Max outreach excludes untagged contacts and rechecks matching at send time; admins explicitly review tracks. Why: a missing track must not silently bypass matching.
- Company-track research retains official source evidence and leaves uncertain matches untagged; contact reads use bounded pagination in admin and outreach. Why: unsupported labels and the Data API row ceiling must not distort company matching.
- Mentor requests use an atomic service-only booking function; internship and payment history are owner/admin-readable server-written records. Why: preserve session limits and never treat manual plan grants as payments.
- Resume outreach sends from each student's own Gmail via the google_mail App User Connector (encrypted keys in `app_user_connections`, `src/lib/outreach-mailer.server.ts`); `OUTREACH_TEST_RECIPIENT` redirects all sends while testing. Why: owner wants HRs to get mail from the student's address; bulk sends must not use Lovable app emails.
- Resumes/certificates live in private buckets under `<user_id>/...`; server functions check the path prefix. Why: storage RLS keys on the first folder.
- Admin access via `user_roles` + `has_role`. Why: avoid privilege escalation.
- Reviewed document writes go through the service-role-only atomic persistence function after authenticated owner/content checks; resume snapshots are trigger-generated. Why: prevent bypassing checks and preserve history without partial certificate saves.
- Courses show only when checked within 30 days (web-found, or reviewed with free credential); progress changes only via explicit controls. Why: stale links and clicks do not establish validity or progress.
- Resume viewing downloads private files through the browser client and uses short-lived object URLs. Why: server-local storage URLs and expired links cannot reliably open in the preview.
- Render PDF pages with dynamically loaded PDF.js and its bundled worker, not browser PDF iframes. Why: embedded browser viewers can stay blank on mobile and in preview contexts.
- Uploaded document objects are immutable to browser users; reviewed record writes are server-only. Why: prevent replacing a file after its content has passed validation.
- Hosting: vite.config.ts pins nitro preset "vercel" for the GitHub→Vercel deploy; Lovable builds override it. Why: the user deploys the synced repo to Vercel.
- Vercel forwards only `/~oauth/:path*` through the published Lovable host via root `vercel.json`; external return URLs must also be allowed in Cloud Auth. Why: Vercel has no managed OAuth proxy and forwarding alone does not authorize a return domain.

- Resume upload and course search require an active, unexpired subscription (`hasActivePlan`). Why: paid plans unlock these features.
- Plan tiers (lite/pro/pro_max) and their limits/feature flags live only in `src/lib/plans.ts` (tested); `subscriptions.plan` stores the tier. Why: one source for daily limits, ATS, personalization and track matching.
- ATS scoring runs on the first reviewed upload and every certificate/update for eligible plans, saves only against the scored version, and exposes an owner-authenticated missing-score recovery action. Why: prevent silent missing scores and attaching stale results to a replaced resume.
- Sign-in pages: /auth (log in), /signup (password + email link verification; typed code needs custom auth emails on an owned domain), /forgot-password, /reset-password share `AuthShell`. Why: owner wants separate linked pages.
