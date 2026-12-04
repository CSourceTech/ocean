import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseResumeFile, rebuildResume, recommendCourses } from "./minotaur.server";
import type { ParsedResume } from "./resume-types";
import { assertCertificateAllowed, courseStatuses, credentialKey, isVerifiedCourse } from "./document-rules";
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
    const { data: profile, error: profileError } = await db.from("profiles").select("full_name,goal").eq("id", context.userId).single();
    if (profileError || !profile?.full_name) throw new Error("Complete your profile before uploading a resume.");
    const { raw, parsed } = await parseResumeFile(db, data.path, data.fileName, profile.full_name);
    const { data: existing } = await db.from("resumes").select("version").eq("user_id", context.userId).maybeSingle();
    // Privileged persistence is limited to this authenticated owner's reviewed document.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("save_reviewed_document", { p_user_id: context.userId, p_expected_version: existing?.version ?? 0, p_path: data.path, p_name: data.fileName, p_raw: raw, p_parsed: parsed });
    if (error) throw new Error(error.message);
    try { await recommendCourses(db, context.userId, parsed, profile.goal); }
    catch { return { ok: true, warning: "Your resume is saved. Course matching could not finish; try refreshing your courses." }; }
    return { ok: true, warning: null };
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
    return { updated: true };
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
      db.from("resumes").select("file_path,file_name,parsed,version,updated_at").eq("user_id", uid).maybeSingle(),
      db.from("recommendations").select("id,reason,score,status,course:courses(id,title,provider,category,url,cert_status,verification_status,checked_at,free_certificate)").eq("user_id", uid).order("score", { ascending: false }).limit(100),
      db.from("certificates").select("id,title,issuer,course_id,review_status,created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(1000),
      db.from("outreach_sends").select("id", { count: "exact", head: true }).eq("user_id", uid),
      db.from("subscriptions").select("status,expires_at").eq("user_id", uid).maybeSingle(),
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
      isAdmin: !!admin.data,
    };
  });

export const refreshRecommendations = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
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
      db.from("hr_contacts").select("id,name,email,company,industry,location,active").order("created_at", { ascending: false }).limit(200),
      db.from("profiles").select("id,full_name,email,college,goal,created_at").order("created_at", { ascending: false }).limit(200),
      db.from("outreach_sends").select("id", { count: "exact", head: true }),
      db.from("courses").select("id", { count: "exact", head: true }),
    ]);
    const contactCount = await db.from("hr_contacts").select("id", { count: "exact", head: true });
    return { contacts: contacts.data ?? [], contactCount: contactCount.count ?? 0, students: students.data ?? [], totalSends: sends.count ?? 0, courseCount: courses.count ?? 0 };
  });

export const importContacts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ rows: z.array(z.object({ name: z.string().max(200).optional(), email: z.string().trim().toLowerCase().email().max(255), company: z.string().max(200).optional(), industry: z.string().max(120).optional(), location: z.string().max(120).optional() })).max(5000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("hr_contacts").upsert(data.rows.map((r) => ({ email: r.email, name: r.name ?? null, company: r.company ?? null, industry: r.industry ?? null, location: r.location ?? null })), { onConflict: "email", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    return { imported: data.rows.length };
  });
