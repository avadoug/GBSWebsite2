import { describe, expect, it } from "vitest";
import { __test__ } from "./route";

describe("OAuth callback destination", () => {
  it("allows same-origin relative paths", () => expect(__test__.safeDestination("/settings?tab=profile")).toBe("/settings?tab=profile"));
  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)"])("rejects unsafe redirect %s", value => {
    expect(__test__.safeDestination(value)).toBe("/chat");
  });
});
