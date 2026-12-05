import { describe, expect, it } from "vitest";
import { contactFits, dailyLimit, hasAts, hasMentorship } from "@/lib/plans";

describe("plans", () => {
  it("daily limits per plan", () => { expect(dailyLimit("lite")).toBe(30); expect(dailyLimit("pro")).toBe(70); expect(dailyLimit("pro_max")).toBe(100); });
  it("ATS only on Pro and Pro Max", () => { expect(hasAts("lite")).toBe(false); expect(hasAts("pro")).toBe(true); expect(hasAts("pro_max")).toBe(true); });
  it("mentors only on Pro Max", () => { expect(hasMentorship("pro")).toBe(false); expect(hasMentorship("pro_max")).toBe(true); });
  it("technical resume goes only to technical HRs on Pro", () => {
    expect(contactFits("pro", "technical", "technical")).toBe(true);
    expect(contactFits("pro", "technical", "non-technical")).toBe(false);
    expect(contactFits("pro_max", "business", "technical")).toBe(false);
    expect(contactFits("lite", "technical", "non-technical")).toBe(true);
  });
  it("requires reviewed contact tracks for Pro and Pro Max", () => {
    expect(contactFits("pro", "technical", null)).toBe(false);
    expect(contactFits("pro_max", "technical", undefined)).toBe(false);
    expect(contactFits("pro", null, "technical")).toBe(false);
    expect(contactFits("pro", "technical", "any")).toBe(true);
    expect(contactFits("lite", "technical", null)).toBe(true);
  });
});
