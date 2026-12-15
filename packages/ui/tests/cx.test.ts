import { describe, expect, it } from "vitest";
import { cx } from "../src/cx";

describe("cx", () => {
  it("lets the caller's classes replace the component's, theme tokens included", () => {
    expect(cx("bg-primary px-6 text-on-primary", "bg-accent text-text")).toBe("px-6 bg-accent text-text");
    expect(cx("text-sm text-muted", "text-lg")).toBe("text-muted text-lg");
    expect(cx("rounded-control", "rounded-card")).toBe("rounded-card");
    expect(cx("py-section", "py-4")).toBe("py-4");
    expect(cx("font-display font-semibold", "font-body")).toBe("font-semibold font-body");
    expect(cx("a", false, null, undefined, "b")).toBe("a b");
  });
});
