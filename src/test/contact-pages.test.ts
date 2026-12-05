import { expect, it } from "vitest";
import { readContactPages } from "@/lib/contact-pages";

it("includes the entire 1842-contact company pool beyond the API ceiling", async () => {
  const source = Array.from({ length: 1842 }, (_, id) => ({ id }));
  const result = await readContactPages(async (from, to) => ({ data: source.slice(from, to + 1), error: null }));
  expect(result.data).toHaveLength(1842);
  expect(result.data.at(-1)?.id).toBe(1841);
  expect(new Set(result.data.map((row) => row.id)).size).toBe(1842);
});

it("does not treat an unreadable contact page as a complete matching pool", async () => {
  const result = await readContactPages(async () => ({ data: null, error: "Contact read failed" }));
  expect(result.error).toBe("Contact read failed");
});