import { describe, expect, it } from "vitest";
import { pickContacts } from "@/lib/outreach";

const ids = Array.from({ length: 300 }, (_, i) => `c${i}`);

describe("daily outreach", () => {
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
