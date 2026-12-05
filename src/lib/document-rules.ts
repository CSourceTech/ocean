import type { ParsedResume } from "./resume-types";

export const courseStatuses = ["recommended", "started", "inactive", "completed"] as const;
export type CourseStatus = typeof courseStatuses[number];
export function normalizeIdentity(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
export function matchesName(actual: string, expected: string) {
  const a = normalizeIdentity(actual).split(" ").filter(Boolean);
  const b = normalizeIdentity(expected).split(" ").filter(Boolean);
  return a.length > 0 && b.length > 0 && a.length === b.length && a.every((part) => b.includes(part));
}
export function validateResumeIdentity(resume: ParsedResume, name: string, isResume: boolean) {
  if (!isResume || (!resume.education.length && !resume.experience.length)) throw new Error("This file does not appear to be a resume. Upload your own resume.");
  if (!matchesName(resume.name, name)) throw new Error("The name on this resume does not match your profile. Upload your own resume or correct your profile name first.");
}
export function credentialKey(title: string, issuer: string) {
  return `${normalizeIdentity(issuer)}|${normalizeIdentity(title)}`;
}
export function assertCertificateAllowed(status: string | null) {
  if (status !== "completed") throw new Error("Mark the course as done before uploading its certificate.");
}
export function assertCertificateReview(review: { is_certificate: boolean; recipient: string; title_matches: boolean; issuer_matches: boolean; completion_confirmed: boolean }, name: string) {
  if (!review.is_certificate || !review.completion_confirmed) throw new Error("This file does not show an earned completion certificate or badge.");
  if (!matchesName(review.recipient, name)) throw new Error("The recipient name on this certificate does not match your profile.");
  if (!review.title_matches || !review.issuer_matches) throw new Error("The certificate does not match the selected course and issuer.");
}
export function isVerifiedCourse(course: { verification_status: string; free_certificate: boolean; checked_at: string | null }, now = Date.now()) {
  const checked = course.checked_at ? Date.parse(course.checked_at) : NaN;
  const fresh = Number.isFinite(checked) && checked <= now && now - checked < 30 * 86400000;
  // "web" = found live on the internet and its link opened at check time.
  return fresh && (course.verification_status === "web" || (course.verification_status === "verified" && course.free_certificate));
}
export function hasActivePlan(sub: { status: string; expires_at: string | null } | null, now = Date.now()) {
  return !!sub && sub.status === "active" && !!sub.expires_at && Date.parse(sub.expires_at) > now;
}
export function assertDocumentFormat(bytes: Uint8Array, fileName: string, certificate = false) {
  if (!bytes.length || bytes.length > 10 * 1024 * 1024) throw new Error("Choose a file smaller than 10 MB.");
  const ext = fileName.toLowerCase().split(".").at(-1);
  const starts = (...signature: number[]) => signature.every((n, i) => bytes[i] === n);
  if (ext === "pdf" && starts(37, 80, 68, 70, 45)) return "application/pdf";
  if (!certificate && ext === "docx" && starts(80, 75, 3, 4)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (!certificate && ext === "txt" && !bytes.includes(0)) return "text/plain";
  if (certificate && (ext === "jpg" || ext === "jpeg") && starts(255, 216, 255)) return "image/jpeg";
  if (certificate && ext === "png" && starts(137, 80, 78, 71, 13, 10, 26, 10)) return "image/png";
  if (certificate && ext === "webp" && starts(82, 73, 70, 70) && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP") return "image/webp";
  throw new Error(certificate ? "Upload a valid PDF, PNG, JPG or WebP certificate." : "Upload a valid PDF, DOCX or TXT resume. Older DOC files must be saved as DOCX or PDF first.");
}