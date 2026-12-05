import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PLANS } from "./plans";
import { validatePlacementDates } from "./student-services";
async function requireAdmin(db: SupabaseClient, id: string) {
  const role = await db.rpc("has_role", { _user_id: id, _role: "admin" });
  if (role.error || !role.data) throw new Error("Admins only");
}
export const getAdminOperations = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context.supabase, context.userId);
  const [subscriptions, bookings, internships, payments, untagged] = await Promise.all([
    context.supabase.from("subscriptions").select("*").order("user_id").limit(1000),
    context.supabase.from("mentor_bookings").select("*").order("created_at", { ascending: false }).limit(500),
    context.supabase.from("internship_placements").select("*").order("updated_at", { ascending: false }).limit(500),
    context.supabase.from("payment_history").select("*").order("created_at", { ascending: false }).limit(500),
    context.supabase.from("hr_contacts").select("id", { count: "exact", head: true }).is("track", null),
  ]);
  if ([subscriptions, bookings, internships, payments, untagged].some((r) => r.error)) throw new Error("Could not load admin services");
  return { subscriptions: subscriptions.data ?? [], bookings: bookings.data ?? [], internships: internships.data ?? [], payments: payments.data ?? [], untagged: untagged.count ?? 0 };
});
export const updateStudentPlan = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
.inputValidator((d) => z.object({ userId: z.string().uuid(), plan: z.enum(["lite", "pro", "pro_max"]), status: z.enum(["active", "pending", "cancelled"]), expiresAt: z.iso.datetime().nullable() }).parse(d))
.handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  if (data.status === "active" && (!data.expiresAt || Date.parse(data.expiresAt) <= Date.now())) throw new Error("Active plans need a future expiry date");
  const profile = await context.supabase.from("profiles").select("id").eq("id", data.userId).maybeSingle();
  if (profile.error || !profile.data) throw new Error("Student not found");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const saved = await supabaseAdmin.from("subscriptions").upsert({ user_id: data.userId, plan: data.plan, status: data.status, expires_at: data.expiresAt, amount: PLANS[data.plan].price });
  if (saved.error) throw new Error("Could not save the student's plan");
  return { ok: true };
});
export const updateContactTracks = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
.inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(5000), track: z.enum(["technical", "non-technical", "any"]) }).parse(d))
.handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  const saved = await context.supabase.from("hr_contacts").update({ track: data.track }).in("id", data.ids).select("id");
  if (saved.error) throw new Error("Could not update company matching");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const resumed = await supabaseAdmin.from("outreach_sends").update({ status: "queued" }).in("contact_id", data.ids).eq("status", "skipped");
  if (resumed.error) throw new Error("Tracks saved, but pending outreach could not be resumed");
  return { updated: saved.data?.length ?? 0 };
});
export const manageMentorBooking = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
.inputValidator((d) => z.object({ id: z.string().uuid(), status: z.enum(["scheduled", "completed", "cancelled"]), scheduledAt: z.iso.datetime().nullable(), notes: z.string().max(2000) }).parse(d))
.handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  const booking = await context.supabase.from("mentor_bookings").select("status,scheduled_at").eq("id", data.id).maybeSingle();
  if (booking.error || !booking.data) throw new Error("Session not found");
  if (data.status === "scheduled" && (!data.scheduledAt || Date.parse(data.scheduledAt) <= Date.now())) throw new Error("Choose a future scheduled time");
  if (data.status === "completed" && (booking.data.status !== "scheduled" || !booking.data.scheduled_at || Date.parse(booking.data.scheduled_at) > Date.now())) throw new Error("Only a scheduled session that has taken place can be completed");
  if (booking.data.status === "cancelled" || booking.data.status === "completed") throw new Error("This session is already closed");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const saved = await supabaseAdmin.from("mentor_bookings").update({ status: data.status, scheduled_at: data.scheduledAt ?? booking.data.scheduled_at, notes: data.notes }).eq("id", data.id).eq("status", booking.data.status);
  if (saved.error) throw new Error("Could not update the session");
  return { ok: true };
});
export const manageInternship = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
.inputValidator((d) => z.object({ userId: z.string().uuid(), organization: z.string().trim().max(200), status: z.enum(["requested", "assigned", "active", "completed"]), startsOn: z.iso.date().nullable(), endsOn: z.iso.date().nullable(), certificateUrl: z.union([z.literal(""),z.url().startsWith("https://")]), notes: z.string().max(2000) }).parse(d))
.handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  validatePlacementDates(data.status, data.startsOn, data.endsOn);
  if (data.status !== "requested" && !data.organization) throw new Error("Enter the placement organization");
  if (data.status === "completed" && !data.certificateUrl) throw new Error("Add the earned certificate link");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const saved = await supabaseAdmin.from("internship_placements").update({ organization: data.organization || null, status: data.status, starts_on: data.startsOn, ends_on: data.endsOn, certificate_url: data.certificateUrl || null, notes: data.notes, updated_at: new Date().toISOString() }).eq("user_id", data.userId);
  if (saved.error) throw new Error("Could not update the placement");
  return { ok: true };
});
