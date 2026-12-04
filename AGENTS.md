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
- Course matching: the text model picks from the `courses` table catalog (index list in prompt); switch to embeddings once the bank exceeds ~1,000 rows. Why: small bank fits in one prompt.
- Daily outreach selection lives in `src/lib/outreach.ts` (`pickContacts`, tested); the cron route only queues rows. Why: keep the sending rule testable and separate from the mail transport.
- Resume bulk outreach must not use Lovable app emails (one-to-one only); it needs the owner's own SMTP/mail transport. Why: bulk sends violate app-email rules.
- Resumes/certificates live in private buckets under `<user_id>/...`; server functions check the path prefix. Why: storage RLS keys on the first folder.
- Admin access via `user_roles` + `has_role`. Why: avoid privilege escalation.
- Reviewed document writes go through the service-role-only atomic persistence function after authenticated owner/content checks; resume snapshots are trigger-generated. Why: prevent bypassing checks and preserve history without partial certificate saves.
- Course links and new matching require recent direct-provider review and a free completion credential; progress is changed only by explicit controls. Why: directory links and clicks do not establish course validity or learning progress.
- Resume viewing downloads private files through the browser client and uses short-lived object URLs. Why: server-local storage URLs and expired links cannot reliably open in the preview.
- Render PDF pages with dynamically loaded PDF.js and its bundled worker, not browser PDF iframes. Why: embedded browser viewers can stay blank on mobile and in preview contexts.
- Uploaded document objects are immutable to browser users; reviewed record writes are server-only. Why: prevent replacing a file after its content has passed validation.
- Hosting: vite.config.ts pins nitro preset "vercel" for the GitHub→Vercel deploy; Lovable builds override it. Why: the user deploys the synced repo to Vercel.
