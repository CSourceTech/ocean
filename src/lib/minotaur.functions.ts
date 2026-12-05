import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseResumeFile, rebuildResume, recommendCourses } from "./minotaur.server";
import type { ParsedResume } from "./resume-types";
import { assertCertificateAllowed, courseStatuses, credentialKey, hasActivePlan, isVerifiedCourse } from "./document-rules";
import type { SupabaseClient } from "@supabase/supabase-js";

async function requirePlan(db: SupabaseClient, userId: string) {
  const { data } = await db.from("subscriptions").select("status,expires_at,plan").eq("user_id", userId).maybeSingle();
  if (!hasActivePlan(data)) throw new Error("Activate your Ocean plan to use this.");
  return asPlan(data?.plan);
}
import { asPlan, hasAts } from "./plans";
import { scoreAndSaveAts, scoreResumeUpdate } from "./ats.server";
import { reviewCertificate } from "./certificate.server";

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    full_name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(255),
    mobile: z.string().trim().min(8).max(20),
    college: z.string().trim().min(2).max(200),
    goal: z.string().trim().min(2).max(200),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").upsert({ id: context.userId, ...data, onboarded: true });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const analyzeResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ path: z.string().min(1).max(500), fileName: z.string().min(1).max(300) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    if (!data.path.startsWith(`${context.userId}/`)) throw new Error("Invalid file");
    const plan = await requirePlan(db, context.userId);
    const { data: profile, error: profileError } = await db.from("profiles").select("full_name,goal").eq("id", context.userId).single();
    if (profileError || !profile?.full_name) throw new Error("Complete your profile before uploading a resume.");
    const { raw, parsed } = await parseResumeFile(db, data.path, data.fileName, profile.full_name);
    const { data: existing } = await db.from("resumes").select("version").eq("user_id", context.userId).maybeSingle();
    // Privileged persistence is limited to this authenticated owner's reviewed document.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("save_reviewed_document", { p_user_id: context.userId, p_expected_version: existing?.version ?? 0, p_path: data.path, p_name: data.fileName, p_raw: raw, p_parsed: parsed });
    if (error) throw new Error(error.message);
    const warnings: string[] = [];
    const atsWarning = await scoreResumeUpdate(plan, context.userId, parsed, profile.goal, (existing?.version ?? 0) + 1);
    if (atsWarning) warnings.push(atsWarning);
    try { await recommendCourses(db, context.userId, parsed, profile.goal); }
    catch { warnings.push("Your resume is saved. Course matching could not finish; try refreshing your courses."); }
    return { ok: true, warning: warnings.length ? warnings.join(" ") : null };
  });

export const addCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ path: z.string().min(1).max(500), title: z.string().trim().min(2).max(200), issuer: z.string().trim().min(2).max(120), courseId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    if (!data.path.startsWith(`${context.userId}/`)) throw new Error("Invalid file");
    const { data: profile } = await db.from("profiles").select("full_name").eq("id", context.userId).single();
    if (!profile?.full_name) throw new Error("Complete your profile first.");
    let title = data.title, issuer = data.issuer;
    if (data.courseId) {
      const { data: rec } = await db.from("recommendations").select("status,course:courses(title,provider)").eq("user_id", context.userId).eq("course_id", data.courseId).single();
      assertCertificateAllowed(rec?.status ?? null);
      if (!rec?.course) throw new Error("Course not found.");
      title = rec.course.title; issuer = rec.course.provider;
    }
    const { data: existingCerts, error: certError } = await db.from("certificates").select("title,issuer,content_hash,credential_key,course_id").eq("user_id", context.userId).order("created_at").limit(1000);
    if (certError) throw new Error("Could not check your existing certificates.");
    const key = credentialKey(title, issuer);
    if (existingCerts?.some((c) => c.credential_key === key || credentialKey(c.title, c.issuer ?? "") === key || (data.courseId !== null && c.course_id === data.courseId))) throw new Error("This certificate is already on your resume.");
    const { data: resume } = await db.from("resumes").select("parsed,version").eq("user_id", context.userId).maybeSingle();
    if (!resume?.parsed) throw new Error("Upload your resume before adding a certificate.");
    const review = await reviewCertificate(db, data.path, title, issuer, profile.full_name);
    if (existingCerts?.some((c) => c.content_hash === review.hash)) throw new Error("This certificate file has already been uploaded.");
    const parsed = structuredClone(resume.parsed) as unknown as ParsedResume;
    const label = `${title} — ${issuer}`;
    if (!parsed.certifications.includes(label)) parsed.certifications.push(label);
    const version = resume.version + 1;
    const path = await rebuildResume(db, context.userId, parsed, version);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("save_reviewed_document", { p_user_id: context.userId, p_expected_version: resume.version, p_path: path, p_name: `minotaur-resume-v${version}.pdf`, p_raw: "", p_parsed: parsed, p_certificate: { file_path: data.path, title, issuer, course_id: data.courseId, content_hash: review.hash, credential_key: review.key, review_notes: review.evidence } });
    if (error) throw new Error(error.code === "23505" ? "This certificate has already been uploaded." : error.message);
    const { data: sub } = await db.from("subscriptions").select("plan,status,expires_at").eq("user_id", context.userId).maybeSingle();
    let warning: string | null = null;
    if (hasActivePlan(sub) && hasAts(sub?.plan)) { const { data: g } = await db.from("profiles").select("goal").eq("id", context.userId).single(); warning = await scoreResumeUpdate(asPlan(sub?.plan), context.userId, parsed, g?.goal ?? null, version); }
    return { updated: true, warning };
  });

export const calculateAtsScore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const plan = await requirePlan(context.supabase, context.userId);
    if (!hasAts(plan)) throw new Error("ATS scoring is included in Pro and Pro Max.");
    const [resume, profile] = await Promise.all([
      context.supabase.from("resumes").select("parsed,version,ats_score,ats_tips").eq("user_id", context.userId).maybeSingle(),
      context.supabase.from("profiles").select("goal").eq("id", context.userId).maybeSingle(),
    ]);
    if (resume.error || profile.error) throw new Error("Could not load your resume for scoring.");
    if (!resume.data?.parsed) throw new Error("Upload your resume first.");
    if (resume.data.ats_score != null) return { ats_score: resume.data.ats_score, ats_tips: resume.data.ats_tips };
    return scoreAndSaveAts(context.userId, resume.data.parsed as unknown as ParsedResume, profile.data?.goal ?? null, resume.data.version);
  });

export const setCourseStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status: z.enum(courseStatuses) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: updated, error } = await context.supabase.from("recommendations").update({ status: data.status }).eq("id", data.id).eq("user_id", context.userId).select("id").single();
    if (error || !updated) throw new Error("Could not save course progress. Please try again.");
    return { ok: true };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const uid = context.userId;
    const [profile, resume, recs, certs, sends, sub, admin, versions] = await Promise.all([
      db.from("profiles").select("*").eq("id", uid).maybeSingle(),
      db.from("resumes").select("file_path,file_name,parsed,version,updated_at,ats_score,ats_tips").eq("user_id", uid).maybeSingle(),
      db.from("recommendations").select("id,reason,score,status,course:courses(id,title,provider,category,url,cert_status,verification_status,checked_at,free_certificate)").eq("user_id", uid).order("score", { ascending: false }).limit(100),
      db.from("certificates").select("id,title,issuer,course_id,review_status,created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(1000),
      db.from("outreach_sends").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("status", "sent"),
      db.from("subscriptions").select("status,expires_at,plan").eq("user_id", uid).maybeSingle(),
      db.from("user_roles").select("role").eq("user_id", uid).eq("role", "admin").maybeSingle(),
      db.from("resume_versions").select("version,file_path,file_name,created_at").eq("user_id", uid).order("version", { ascending: false }).limit(1000),
    ]);
    for (const result of [profile, resume, recs, certs, versions]) if (result.error) throw new Error("Could not load your dashboard. Please refresh and try again.");
    return {
      profile: profile.data,
      resume: resume.data ? { ...resume.data, parsed: resume.data.parsed as unknown as ParsedResume | null } : null,
      versions: versions.data ?? [],
      recommendations: (recs.data ?? []).map((r) => ({ ...r, course: r.course ? { ...r.course, available: isVerifiedCourse(r.course) } : null })).filter((r) => r.course?.available || r.status !== "recommended"),
      certificates: certs.data ?? [],
      totalSent: sends.count ?? 0,
      subscription: sub.data,
      planActive: hasActivePlan(sub.data),
    plan: asPlan(sub.data?.plan),
      isAdmin: !!admin.data,
    };
  });

export const refreshRecommendations = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requirePlan(context.supabase, context.userId);
  const { data: resume } = await context.supabase.from("resumes").select("parsed").eq("user_id", context.userId).single();
  const { data: profile } = await context.supabase.from("profiles").select("goal").eq("id", context.userId).single();
  if (!resume?.parsed) throw new Error("Upload your resume first.");
  await recommendCourses(context.supabase, context.userId, resume.parsed as unknown as ParsedResume, profile?.goal ?? null);
  return { ok: true };
});

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { data: admin } = await db.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle();
    if (!admin) throw new Error("Admins only");
    const [contacts, students, sends, courses] = await Promise.all([
      (await import("./contact-pages")).readContactPages((from, to) => db.from("hr_contacts").select("id,name,email,company,industry,location,active,track").order("created_at", { ascending: false }).order("id").range(from, to), 5000),
      db.from("profiles").select("id,full_name,email,college,goal,created_at").order("created_at", { ascending: false }).limit(200),
      db.from("outreach_sends").select("id", { count: "exact", head: true }).eq("status", "sent"),
      db.from("courses").select("id", { count: "exact", head: true }),
    ]);
    if (contacts.error) throw new Error("Could not load the full company contact list");
    const contactCount = await db.from("hr_contacts").select("id", { count: "exact", head: true });
    return { contacts: contacts.data ?? [], contactCount: contactCount.count ?? 0, students: students.data ?? [], totalSends: sends.count ?? 0, courseCount: courses.count ?? 0 };
  });

export const importContacts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ rows: z.array(z.object({ name: z.string().max(200).optional(), email: z.string().trim().toLowerCase().email().max(255), company: z.string().max(200).optional(), industry: z.string().max(120).optional(), location: z.string().max(120).optional(), track: z.enum(["technical", "non-technical", "any"]).optional() })).max(5000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Admins only");
    const { error } = await context.supabase.from("hr_contacts").upsert(data.rows.map((r) => ({ email: r.email, ...(r.name !== undefined ? { name: r.name } : {}), ...(r.company !== undefined ? { company: r.company } : {}), ...(r.industry !== undefined ? { industry: r.industry } : {}), ...(r.location !== undefined ? { location: r.location } : {}), ...(r.track !== undefined ? { track: r.track } : {}) })), { onConflict: "email" });
    if (error) throw new Error(error.message);
    return { imported: data.rows.length };
  });

export const runOutreachNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle();
    if (!admin) throw new Error("Admins only");
    const { runOutreach } = await import("./outreach-mailer.server");
    return runOutreach();
  });
