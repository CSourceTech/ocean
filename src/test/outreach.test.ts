import { describe, expect, it } from "vitest";
import { pickContacts, outreachDayStart, remainingOutreachQuota } from "@/lib/outreach";

const ids = Array.from({ length: 300 }, (_, i) => `c${i}`);

describe("daily outreach", () => {
  it.each([30, 70, 100])("stops repeated runs at the %i daily quota", (limit) => {
    expect(remainingOutreachQuota(limit, limit - 3)).toBe(3);
    expect(remainingOutreachQuota(limit, limit)).toBe(0);
    expect(remainingOutreachQuota(limit, limit + 1)).toBe(0);
  });
  it("resets quotas at midnight India time", () => {
    expect(outreachDayStart(Date.parse("2026-12-05T18:29:59Z"))).toBe("2026-12-04T18:30:00.000Z");
    expect(outreachDayStart(Date.parse("2026-12-05T18:30:00Z"))).toBe("2026-12-05T18:30:00.000Z");
  });
  it("sends to at most 100 contacts a day", () => {
    expect(pickContacts(ids, [], 1)).toHaveLength(100);
  });
  it("unchanged resume goes only to new contacts", () => {
    const history = ids.slice(0, 100).map((c) => ({ contactId: c, version: 1 }));
    const picked = pickContacts(ids, history, 1);
    expect(picked[0]).toBe("c100");
    expect(picked.every((c) => !history.some((h) => h.contactId === c))).toBe(true);
  });
  it("updated resume is re-sent to contacts already reached first", () => {
    const history = ids.slice(0, 40).map((c) => ({ contactId: c, version: 1 }));
    const picked = pickContacts(ids, history, 2);
    expect(picked.slice(0, 40)).toEqual(ids.slice(0, 40));
    expect(picked[40]).toBe("c40");
  });
});
