import { describe, expect, it } from "vitest";
import { formatDate } from "./dates";

describe("formatDate", () => {
  it("writes a date out in words", () => {
    expect(formatDate("2026-12-01")).toBe("1 December 2026");
  });

  it("uses the UTC date of a timestamp", () => {
    expect(formatDate("2026-12-29T23:30:00Z")).toBe("29 December 2026");
  });
});
