import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { probeAudioDuration } from "./ffmpeg";
import { probeBrowserDuration } from "./media";

class MockAudio {
  static duration = 211.5;
  static fails = false;
  static instances: MockAudio[] = [];

  duration = MockAudio.duration;
  preload = "";
  onloadedmetadata: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause = vi.fn();
  removeAttribute = vi.fn();
  load = vi.fn();
  private source = "";

  constructor() {
    MockAudio.instances.push(this);
  }

  set src(value: string) {
    this.source = value;
    queueMicrotask(() => {
      if (MockAudio.fails) {
        this.onerror?.();
      } else {
        this.onloadedmetadata?.();
      }
    });
  }

  get src() {
    return this.source;
  }
}

beforeEach(() => {
  MockAudio.duration = 211.5;
  MockAudio.fails = false;
  MockAudio.instances = [];
  vi.stubGlobal("Audio", MockAudio);
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-audio");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("probeBrowserDuration", () => {
  it("reads MP3 metadata and releases the object URL", async () => {
    const file = new File(["mp3"], "Mamma Mia.mp3", { type: "audio/mpeg" });

    await expect(probeBrowserDuration(file)).resolves.toBe(211.5);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-audio");
    expect(MockAudio.instances[0].removeAttribute).toHaveBeenCalledWith("src");
  });

  it("returns null when the browser cannot decode the file", async () => {
    MockAudio.fails = true;
    const file = new File(["audio"], "recording.wma", { type: "audio/x-ms-wma" });

    await expect(probeBrowserDuration(file)).resolves.toBeNull();
  });

  it("rejects invalid metadata durations", async () => {
    MockAudio.duration = Number.POSITIVE_INFINITY;
    const file = new File(["audio"], "stream.mp3", { type: "audio/mpeg" });

    await expect(probeBrowserDuration(file)).resolves.toBeNull();
  });
});

describe("probeAudioDuration", () => {
  it("uses browser metadata without starting FFmpeg", async () => {
    const file = new File(["mp3"], "song.mp3", { type: "audio/mpeg" });

    await expect(probeAudioDuration(file)).resolves.toBe(211.5);
  });
});
