import { describe, expect, it } from "vitest";
import { getErrorDetails } from "./errors";

describe("getErrorDetails", () => {
  it("reads messages from errors and strings", () => {
    expect(getErrorDetails(new Error("Worker konnte nicht starten"))).toBe(
      "Worker konnte nicht starten",
    );
    expect(getErrorDetails("Decode failed")).toBe("Decode failed");
  });

  it("handles unknown errors and limits long messages", () => {
    expect(getErrorDetails(null)).toBe("Keine weiteren Details verfügbar.");
    expect(getErrorDetails(new Error("x".repeat(600)))).toHaveLength(501);
  });
});
