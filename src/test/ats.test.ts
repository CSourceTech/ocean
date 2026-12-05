import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ParsedResume } from "@/lib/resume-types";

const mocks = vi.hoisted(() => ({ aiJson: vi.fn(), update: vi.fn(), eq: vi.fn(), select: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@/lib/ai.server", () => ({ aiJson: mocks.aiJson }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: () => ({ update: mocks.update }) } }));
import { scoreAndSaveAts, scoreResumeUpdate } from "@/lib/ats.server";

const resume: ParsedResume = { name: "Student", email: "student@example.com", phone: "", location: "", summary: "Developer", track: "technical", job_family: "Engineering", target_roles: ["Developer"], level: "Junior", skills: ["JavaScript"], experience: [], education: [], certifications: [] };
const result = { score: 78, tips: ["Add quantified project results", "Include target role keywords", "Clarify education dates"] };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.aiJson.mockResolvedValue(result);
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({ eq: mocks.eq, select: mocks.select });
  mocks.select.mockReturnValue({ maybeSingle: mocks.maybeSingle });
  mocks.maybeSingle.mockResolvedValue({ data: { ats_score: 78, ats_tips: result.tips }, error: null });
});

describe("ATS scoring", () => {
  it.each(["pro", "pro_max"] as const)("saves an ATS score on the very first %s resume upload", async (plan) => {
    expect(await scoreResumeUpdate(plan, "student-id", resume, "Developer", 1)).toBeNull();
    expect(mocks.aiJson).toHaveBeenCalledOnce();
    expect(mocks.update).toHaveBeenCalledWith({ ats_score: 78, ats_tips: result.tips });
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "student-id");
    expect(mocks.eq).toHaveBeenCalledWith("version", 1);
  });
  it("keeps ATS scoring excluded from Lite", async () => {
    await scoreResumeUpdate("lite", "student-id", resume, null, 1);
    expect(mocks.aiJson).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("scores a later certificate update against its new version", async () => {
    await scoreResumeUpdate("pro", "student-id", resume, null, 2);
    expect(mocks.eq).toHaveBeenCalledWith("version", 2);
    expect(mocks.update).toHaveBeenNthCalledWith(1, { ats_score: null, ats_tips: null });
  });
  it("reports score-save failures instead of silently claiming success", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { message: "Write failed" } });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await scoreResumeUpdate("pro", "student-id", resume, null, 1)).not.toBeNull();
    vi.restoreAllMocks();
  });
  it("rejects a result when the resume has changed during scoring", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    await expect(scoreAndSaveAts("student-id", resume, null, 1)).rejects.toThrow("resume changed");
  });
  it("does not store invalid scores", async () => {
    mocks.aiJson.mockResolvedValue({ ...result, score: 101 });
    await expect(scoreAndSaveAts("student-id", resume, null, 1)).rejects.toThrow();
    expect(mocks.update).not.toHaveBeenCalled();
  });
});