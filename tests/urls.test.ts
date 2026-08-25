import { describe, expect, it } from "vitest";
import { isSafeHttpUrl, parseSafeHttpUrl } from "@/lib/urls";

describe("url safety", () => {
  it("accepts https URLs", () => {
    expect(isSafeHttpUrl("https://example.com/page")).toBe(true);
  });

  it("rejects javascript URLs", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
  });

  it("rejects localhost", () => {
    expect(isSafeHttpUrl("http://localhost:3000")).toBe(false);
  });

  it("parses a valid https URL", () => {
    expect(parseSafeHttpUrl("https://promote.example/a").hostname).toBe("promote.example");
  });
});
