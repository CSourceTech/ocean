import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hasActivePlan } from "./document-rules";
import { MENTORS } from "./plans";

export const getStudentServices = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [bookings, internship] = await Promise.all([
    context.supabase.from("mentor_bookings").select("*").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(100),
    context.supabase.from("internship_placements").select("*").eq("user_id", context.userId).maybeSingle(),
  ]);
  if (bookings.error || internship.error) throw new Error("Could not load your Pro Max services");
  return { bookings: bookings.data ?? [], internship: internship.data };
});
export const requestMentorSession = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
.inputValidator((d) => z.object({ mentor: z.string(), preferredAt: z.iso.datetime() }).parse(d))
.handler(async ({ context, data }) => {
  if (!MENTORS.some((m) => m.name === data.mentor)) throw new Error("Choose an available mentor");
  const sub = await context.supabase.from("subscriptions").select("status,expires_at,plan").eq("user_id", context.userId).maybeSingle();
  if (!hasActivePlan(sub.data) || sub.data?.plan !== "pro_max") throw new Error("An active Pro Max plan is required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.rpc("request_mentor_booking", { p_user_id: context.userId, p_mentor: data.mentor, p_preferred_at: data.preferredAt });
  if (result.error) throw new Error(result.error.message);
  return { id: result.data };
});
export const requestInternship = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const sub = await context.supabase.from("subscriptions").select("status,expires_at,plan").eq("user_id", context.userId).maybeSingle();
  if (!hasActivePlan(sub.data) || sub.data?.plan !== "pro_max") throw new Error("An active Pro Max plan is required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.from("internship_placements").upsert({ user_id: context.userId, status: "requested" }, { onConflict: "user_id", ignoreDuplicates: true });
  if (result.error) throw new Error("Could not request your internship");
  return { ok: true };
});
