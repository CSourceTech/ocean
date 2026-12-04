import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { pickContacts } from "@/lib/outreach";

export const Route = createFileRoute("/api/public/jobs/daily-outreach")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: subs } = await supabaseAdmin.from("subscriptions").select("user_id").eq("status", "active");
        const { data: contacts } = await supabaseAdmin.from("hr_contacts").select("id").eq("active", true).order("created_at").limit(50000);
        const contactIds = (contacts ?? []).map((c) => c.id);
        let queued = 0;
        for (const s of subs ?? []) {
          const { data: resume } = await supabaseAdmin.from("resumes").select("version").eq("user_id", s.user_id).maybeSingle();
          if (!resume) continue;
          const { data: hist } = await supabaseAdmin.from("outreach_sends").select("contact_id,resume_version").eq("user_id", s.user_id).limit(50000);
          const picked = pickContacts(contactIds, (hist ?? []).map((h) => ({ contactId: h.contact_id, version: h.resume_version })), resume.version);
          if (!picked.length) continue;
          // Status stays "queued" until the sending mailbox (SMTP) is connected.
          await supabaseAdmin.from("outreach_sends").insert(picked.map((contact_id) => ({ user_id: s.user_id, contact_id, resume_version: resume.version, status: "queued" })));
          queued += picked.length;
        }
        return Response.json({ queued });
      },
    },
  },
});
