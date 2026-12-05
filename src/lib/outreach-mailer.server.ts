import { composeOutreachEmail } from "./outreach-email";
import { outreachDayStart, pickContacts, remainingOutreachQuota } from "./outreach";
import { contactFits, dailyLimit, hasPersonalization } from "./plans";
import { hasActivePlan } from "./document-rules";
import { buildResumePdf } from "./resume.server";
import type { ParsedResume } from "./resume-types";
import { readContactPages } from "./contact-pages";

/** Remains enabled until the owner explicitly approves real HR delivery. */
export const OUTREACH_TEST_RECIPIENT: string | null = "jatinsharma4work@gmail.com";
export const OUTREACH_BATCH_PER_STUDENT = OUTREACH_TEST_RECIPIENT ? 3 : 25;
function b64(bytes: Uint8Array) { let s = ""; for (const x of bytes) s += String.fromCharCode(x); return btoa(s); }
const enc = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(new TextEncoder().encode(v))}?=`);
function rawEmail(o: { to: string; replyTo: string | null; subject: string; text: string; file: Uint8Array }) {
  const boundary = `ocean_${crypto.randomUUID()}`;
  const msg = [`To: ${o.to}`, ...(o.replyTo ? [`Reply-To: ${o.replyTo.replace(/[\r\n]/g, "")}`] : []), `Subject: ${enc(o.subject.replace(/[\r\n]/g, " "))}`, "MIME-Version: 1.0", `Content-Type: multipart/mixed; boundary="${boundary}"`, "", `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', "Content-Transfer-Encoding: base64", "", b64(new TextEncoder().encode(o.text)), `--${boundary}`, 'Content-Type: application/pdf; name="resume.pdf"', "Content-Transfer-Encoding: base64", 'Content-Disposition: attachment; filename="resume.pdf"', "", b64(o.file).replace(/.{76}/g, "$&\r\n"), `--${boundary}--`].join("\r\n");
  return b64(new TextEncoder().encode(msg)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function runOutreach() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const token = crypto.randomUUID();
  const lock = await db.rpc("acquire_outreach_lock", { p_token: token });
  if (lock.error) throw new Error("Could not lock outreach processing");
  if (!lock.data) return { queued: 0, sent: 0, failed: 0, note: "Another sending run is already active" };
  let queued = 0, sent = 0, failed = 0;
  try {
    const conn = await import("./appUserConnections.server");
    const { callAsAppUser, appUserReconnectRequired } = await import("@/integrations/lovable/appUserConnector");
    const [subscriptions, contacts, linked] = await Promise.all([
      db.from("subscriptions").select("user_id,status,expires_at,plan").eq("status", "active").order("user_id").limit(1000),
      readContactPages((from, to) => db.from("hr_contacts").select("id,track").eq("active", true).order("created_at").order("id").range(from, to)),
      db.from("app_user_connections").select("user_id").eq("connector_id", conn.GMAIL_CONNECTOR).eq("reconnect_required", false).limit(1000),
    ]);
    if (subscriptions.error || contacts.error || linked.error) throw new Error("Could not load outreach eligibility");
    const linkedIds = new Set((linked.data ?? []).map((r) => r.user_id));
    for (const sub of subscriptions.data ?? []) {
      if (!hasActivePlan(sub) || !linkedIds.has(sub.user_id)) continue;
      const [{ data: resume, error: resumeError }, history, today, profile] = await Promise.all([
        db.from("resumes").select("version,parsed,file_path,file_name").eq("user_id", sub.user_id).maybeSingle(),
        db.from("outreach_sends").select("contact_id,resume_version").eq("user_id", sub.user_id).limit(50000),
        db.from("outreach_sends").select("id", { count: "exact", head: true }).eq("user_id", sub.user_id).in("status", ["sent", "test_sent", "sending", "delivery_unknown"]).gte("sent_at", outreachDayStart()),
        db.from("profiles").select("full_name,email,mobile,college,goal").eq("id", sub.user_id).maybeSingle(),
      ]);
      if (resumeError || history.error || today.error || profile.error) throw new Error("Could not read student outreach state");
      if (!resume?.parsed || !profile.data) continue;
      const remaining = remainingOutreachQuota(dailyLimit(sub.plan), today.count ?? 0);
      if (!remaining) continue;
      const parsed = resume.parsed as unknown as ParsedResume;
      const ids = (contacts.data ?? []).filter((c) => contactFits(sub.plan, parsed.track, c.track)).map((c) => c.id);
      const existingQueue = await db.from("outreach_sends").select("id", { count: "exact", head: true }).eq("user_id", sub.user_id).eq("status", "queued");
      if (existingQueue.error) throw new Error("Could not read email queue");
      if (!(existingQueue.count ?? 0)) {
        const picked = pickContacts(ids, (history.data ?? []).map((h) => ({ contactId: h.contact_id, version: h.resume_version })), resume.version, remaining);
        if (picked.length) {
          const insert = await db.from("outreach_sends").upsert(picked.map((contact_id) => ({ user_id: sub.user_id, contact_id, resume_version: resume.version, status: "queued" })), { onConflict: "user_id,contact_id,resume_version", ignoreDuplicates: true }).select("id");
          if (insert.error) throw new Error("Could not queue emails");
          queued += insert.data?.length ?? 0;
        }
      }
      const rows = await db.from("outreach_sends").select("id,resume_version,contact:hr_contacts(email,name,company,track,active)").eq("user_id", sub.user_id).eq("status", "queued").order("sent_at").limit(remaining);
      if (rows.error) throw new Error("Could not read queued emails");
      const connection = await conn.getConnectionForUser(sub.user_id, conn.GMAIL_CONNECTOR);
      if (!connection || connection.reconnectRequired) continue;
      let attempts = 0;
      let file: Uint8Array | null = null;
      for (const row of rows.data ?? []) {
        const contact = row.contact;
        if (!contact?.active || !contactFits(sub.plan, parsed.track, contact.track)) {
          await db.from("outreach_sends").update({ status: "skipped" }).eq("id", row.id).eq("status", "queued");
          continue;
        }
        if (attempts >= OUTREACH_BATCH_PER_STUDENT) break;
        if (!file) {
          if (resume.file_path && resume.file_name?.toLowerCase().endsWith(".pdf")) {
            const download = await db.storage.from("resumes").download(resume.file_path);
            if (download.error || !download.data) throw new Error("Could not read resume attachment");
            file = new Uint8Array(await download.data.arrayBuffer());
          } else file = await buildResumePdf(parsed);
        }
        const claim = await db.from("outreach_sends").update({ status: "sending", resume_version: resume.version, sent_at: new Date().toISOString() }).eq("id", row.id).eq("status", "queued").select("id").maybeSingle();
        if (claim.error) { failed++; continue; }
        if (!claim.data) continue;
        attempts++;
        try {
          const email = composeOutreachEmail({ student: profile.data, resume: parsed, contact: hasPersonalization(sub.plan) ? contact : null, testNote: OUTREACH_TEST_RECIPIENT ? `[Test send — real recipient would be ${contact.email}]` : undefined });
          const raw = rawEmail({ to: OUTREACH_TEST_RECIPIENT ?? contact.email, replyTo: profile.data.email, ...email, file });
          const response = await callAsAppUser({ gatewayBaseUrl: conn.GATEWAY_BASE_URL, connectionAPIKey: connection.key, connectorId: conn.GMAIL_CONNECTOR, path: "/gmail/v1/users/me/messages/send", requiredScopes: conn.GMAIL_SCOPES, init: { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ raw }) } });
          if (await appUserReconnectRequired(response)) {
            await conn.markReconnectRequired(sub.user_id, conn.GMAIL_CONNECTOR);
            await db.from("outreach_sends").update({ status: "queued" }).eq("id", row.id);
            break;
          }
          if (!response.ok) {
            const body = await response.text();
            console.error("Gmail send failed", response.status, body.slice(0, 300));
            await db.from("outreach_sends").update({ status: response.status >= 500 ? "delivery_unknown" : "failed" }).eq("id", row.id);
            failed++;
            if (response.status === 429 || response.status >= 500) break;
            continue;
          }
          const saved = await db.from("outreach_sends").update({ status: OUTREACH_TEST_RECIPIENT ? "test_sent" : "sent", sent_at: new Date().toISOString() }).eq("id", row.id);
          if (saved.error) throw new Error("Delivery accepted but receipt could not be saved");
          sent++;
        } catch (error) {
          console.error("Outreach delivery needs review", row.id, error instanceof Error ? error.message : "Unknown failure");
          await db.from("outreach_sends").update({ status: "delivery_unknown" }).eq("id", row.id);
          failed++;
          break;
        }
      }
    }
    return { queued, sent, failed, note: OUTREACH_TEST_RECIPIENT ? `Test mode: ${sent} sent to ${OUTREACH_TEST_RECIPIENT}; ${failed} need review` : undefined };
  } finally { await db.rpc("release_outreach_lock", { p_token: token }); }
}
