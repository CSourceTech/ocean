import { describe, expect, it } from "vitest";
import { sessionAllowance, validatePlacementDates } from "@/lib/student-services";
describe("Pro Max services", () => {
  it("allows six sessions per plan year and releases cancelled requests", () => {
    const bookings = Array.from({ length: 6 }, () => ({ status: "requested", created_at: "2026-12-05T08:00:00Z" }));
    expect(sessionAllowance(bookings, "2027-12-05T08:00:00Z").remaining).toBe(0);
    expect(sessionAllowance([...bookings.slice(0, 5), { status: "cancelled", created_at: "2026-12-05T08:00:00Z" }], "2027-12-05T08:00:00Z").remaining).toBe(1);
  });
  it("counts completed sessions and excludes previous plan years", () => {
    expect(sessionAllowance([{ status: "completed", created_at: "2026-12-05T08:00:00Z" }, { status: "completed", created_at: "2025-01-01T00:00:00Z" }], "2027-12-05T08:00:00Z")).toEqual({ used: 1, reserved: 0, remaining: 5 });
  });
  it("requires at least six months of internship", () => {
    expect(() => validatePlacementDates("active", "2026-01-01", "2026-06-30")).toThrow("six months");
    expect(() => validatePlacementDates("active", "2026-01-01", "2026-07-01")).not.toThrow();
  });
  it("rejects internship completion before the end date", () => {
    expect(() => validatePlacementDates("completed", "2026-12-05", "2027-06-05", Date.parse("2026-12-05"))).toThrow("end date");
  });
});