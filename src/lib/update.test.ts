import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APP_VERSION,
  checkForUpdates,
  compareVersions,
  RELEASES_URL,
} from "./update";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("compareVersions", () => {
  it("compares numeric versions and optional v prefixes", () => {
    expect(compareVersions("v0.2.0", "0.1.0")).toBe(1);
    expect(compareVersions("0.1.0", "v0.2.0")).toBe(-1);
    expect(compareVersions("v0.1.0", "0.1.0")).toBe(0);
    expect(compareVersions("0.10.0", "0.9.0")).toBe(1);
  });
});

describe("checkForUpdates", () => {
  it("reports an available newer release", async () => {
    const releaseUrl =
      "https://github.com/EMBEOEL/musiceditor/releases/tag/v99.0.0";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ tag_name: "v99.0.0", html_url: releaseUrl }),
          { status: 200 },
        ),
      ),
    );

    await expect(checkForUpdates()).resolves.toEqual({
      currentVersion: APP_VERSION,
      latestVersion: "99.0.0",
      updateAvailable: true,
      releaseUrl,
    });
  });

  it("reports the current version as up to date", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ tag_name: `v${APP_VERSION}` }), {
          status: 200,
        }),
      ),
    );

    const result = await checkForUpdates();
    expect(result.latestVersion).toBe(APP_VERSION);
    expect(result.updateAvailable).toBe(false);
    expect(result.releaseUrl).toBe(RELEASES_URL);
  });

  it("handles repositories without releases", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Not found", { status: 404 })),
    );

    await expect(checkForUpdates()).resolves.toEqual({
      currentVersion: APP_VERSION,
      latestVersion: null,
      updateAvailable: false,
      releaseUrl: RELEASES_URL,
    });
  });

  it("rejects server errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Error", { status: 500 })),
    );

    await expect(checkForUpdates()).rejects.toThrow("Status 500");
  });
});
