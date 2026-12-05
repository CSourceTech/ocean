export type PlanId = "lite" | "pro" | "pro_max";

export const PLANS: Record<PlanId, { name: string; price: number; mrp: number; daily: number; features: string[] }> = {
  lite: { name: "Lite", price: 1999, mrp: 2500, daily: 30, features: ["30 job applications daily", "Course & certification recommendations"] },
  pro: { name: "Pro", price: 8500, mrp: 12500, daily: 70, features: ["70 job applications daily", "Course & certification recommendations", "ATS score after every resume update", "Personalized emails from your own Gmail", "Sent only to companies matching your profile (technical / non-technical)"] },
  pro_max: { name: "Pro Max", price: 20000, mrp: 25000, daily: 100, features: ["100 job applications daily", "Everything in Pro", "6 interview prep sessions a year with top mentors", "6-month internship / apprenticeship with certificate at CampaigningSource or partner companies"] },
};

export const MENTORS = [
  { name: "Shaurya", role: "HR Head, MinuteHire" },
  { name: "Mohit Tyagi", role: "Senior Manager, Deloitte" },
  { name: "Sudhir Chauhan", role: "Country Collection Manager, HP" },
];

export const asPlan = (p: string | null | undefined): PlanId => (p === "pro" || p === "pro_max" ? p : "lite");
export const dailyLimit = (p: string | null | undefined) => PLANS[asPlan(p)].daily;
export const hasAts = (p: string | null | undefined) => asPlan(p) !== "lite";
export const hasPersonalization = (p: string | null | undefined) => asPlan(p) !== "lite";
export const hasMentorship = (p: string | null | undefined) => asPlan(p) === "pro_max";

/** Untagged contacts require admin review before Pro/Pro Max outreach. */
export function contactFits(plan: string | null | undefined, resumeTrack: string | null | undefined, contactTrack: string | null | undefined) {
  if (!hasPersonalization(plan)) return true;
  if (!contactTrack || !resumeTrack) return false;
  if (contactTrack === "any") return true;
  const tech = resumeTrack === "technical";
  return contactTrack === (tech ? "technical" : "non-technical");
}
