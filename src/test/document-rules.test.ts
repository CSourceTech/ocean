import { describe, expect, it } from "vitest";
import { assertCertificateAllowed, assertCertificateReview, assertDocumentFormat, credentialKey, courseStatuses, isVerifiedCourse, matchesName, validateResumeIdentity } from "@/lib/document-rules";
import type { ParsedResume } from "@/lib/resume-types";
const resume: ParsedResume = { name: "Jatin Kumar", email: "", phone: "", location: "", summary: "", track: "technical", job_family: "Technology", target_roles: [], level: "Beginner", skills: [], experience: [], education: ["College"], certifications: [] };
const review = { is_certificate: true, recipient: "Jatin Kumar", title_matches: true, issuer_matches: true, completion_confirmed: true };
describe("Document and course rules", () => {
  it("rejects someone else's resume", () => { expect(() => validateResumeIdentity({ ...resume, name: "Other Person" }, "Jatin Kumar", true)).toThrow(); });
  it("rejects non-resume documents", () => { expect(() => validateResumeIdentity(resume, "Jatin Kumar", false)).toThrow(); });
  it("rejects certificates belonging to someone else", () => { expect(() => assertCertificateReview({ ...review, recipient: "Other Person" }, "Jatin Kumar")).toThrow(); });
  it("rejects wrong course certificates", () => { expect(() => assertCertificateReview({ ...review, title_matches: false }, "Jatin Kumar")).toThrow(); });
  it("rejects wrong issuer certificates", () => { expect(() => assertCertificateReview({ ...review, issuer_matches: false }, "Jatin Kumar")).toThrow(); });
  it("rejects enrollment receipts without completion", () => { expect(() => assertCertificateReview({ ...review, completion_confirmed: false }, "Jatin Kumar")).toThrow(); });
  it("allows certificate upload only after marking done", () => { for (const s of ["recommended", "started", "inactive"]) expect(() => assertCertificateAllowed(s)).toThrow(); expect(() => assertCertificateAllowed("completed")).not.toThrow(); });
  it("provides separate active, in-progress, inactive and done states", () => { expect(courseStatuses).toEqual(["recommended", "started", "inactive", "completed"]); });
  it("normalizes duplicate credential names", () => { expect(credentialKey(" Python ", "KAGGLE")).toBe(credentialKey("python", "Kaggle")); expect(credentialKey("Pandas", "Kaggle")).not.toBe(credentialKey("Python", "Kaggle")); });
  it("requires reviewed free-certificate links", () => { const now = Date.parse("2026-12-03T20:00:00Z"); const course = { verification_status: "verified", free_certificate: true, checked_at: "2026-12-03T19:00:00Z" }; expect(isVerifiedCourse(course, now)).toBe(true); expect(isVerifiedCourse({ ...course, verification_status: "unverified" }, now)).toBe(false); expect(isVerifiedCourse({ ...course, free_certificate: false }, now)).toBe(false); expect(isVerifiedCourse({ ...course, checked_at: "2026-10-01T00:00:00Z" }, now)).toBe(false); });
  it("does not accept a renamed image as a PDF", () => { expect(() => assertDocumentFormat(new Uint8Array([137, 80, 78, 71]), "fake.pdf")).toThrow(); });
  it("accepts equivalent full names but not missing recipient names", () => { expect(matchesName("Kumar Jatin", "Jatin Kumar")).toBe(true); expect(matchesName("", "Jatin Kumar")).toBe(false); });
});