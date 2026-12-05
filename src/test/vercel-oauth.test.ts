import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Vercel OAuth forwarding", () => {
  it("forwards only OAuth paths to the published authentication host", () => {
    const config = JSON.parse(readFileSync("vercel.json", "utf8"));
    expect(config.rewrites).toEqual([
      {
        source: "/~oauth/:path*",
        destination: "https://resume-roots-course-finder.lovable.app/~oauth/:path*",
      },
    ]);
  });
});