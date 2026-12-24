import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { isAllowedReleaseUrl } = require("../electron/external-links.cjs");

describe("external release links", () => {
  it("allows only HTTPS links to this project's releases", () => {
    expect(
      isAllowedReleaseUrl("https://github.com/EMBEOEL/musiceditor/releases"),
    ).toBe(true);
    expect(
      isAllowedReleaseUrl(
        "https://github.com/EMBEOEL/musiceditor/releases/tag/v0.2.0",
      ),
    ).toBe(true);
    expect(
      isAllowedReleaseUrl(
        "https://github.com/EMBEOEL/musiceditor/releases/download/v0.2.0/Musiceditor.deb",
      ),
    ).toBe(true);
  });

  it("rejects unsafe or unrelated links", () => {
    expect(
      isAllowedReleaseUrl("http://github.com/EMBEOEL/musiceditor/releases"),
    ).toBe(false);
    expect(
      isAllowedReleaseUrl(
        "https://github.com.evil.example/EMBEOEL/musiceditor/releases",
      ),
    ).toBe(false);
    expect(
      isAllowedReleaseUrl("https://github.com/another/project/releases"),
    ).toBe(false);
    expect(isAllowedReleaseUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedReleaseUrl("not a url")).toBe(false);
  });
});
