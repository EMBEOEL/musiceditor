import { describe, expect, it } from "vitest";
import {
  buildAudioFilters,
  buildOutputArguments,
  clamp,
  formatBytes,
  formatTime,
  MAX_FILE_SIZE,
  replaceFileExtension,
  validateAudioFile,
  validateAudioSettings,
} from "./audio";
import type { AudioSettings } from "./audio";

const settings: AudioSettings = {
  start: 5,
  end: 15,
  volume: 80,
  fadeIn: 2,
  fadeOut: 3,
  noiseReduction: 0,
  declip: 0,
  format: "mp3",
  bitrate: 192,
};

describe("validateAudioFile", () => {
  it("accepts supported audio files", () => {
    expect(
      validateAudioFile({
        name: "song.mp3",
        size: 1024,
        type: "audio/mpeg",
      }),
    ).toBeNull();
    expect(
      validateAudioFile({
        name: "recording.unknown",
        size: 1024,
        type: "audio/wav",
      }),
    ).toBeNull();
  });

  it("rejects empty, large and unsupported files", () => {
    expect(
      validateAudioFile({ name: "empty.mp3", size: 0, type: "audio/mpeg" }),
    ).toMatch("leer");
    expect(
      validateAudioFile({
        name: "large.wav",
        size: MAX_FILE_SIZE + 1,
        type: "audio/wav",
      }),
    ).toMatch("250 MB");
    expect(
      validateAudioFile({
        name: "document.pdf",
        size: 1024,
        type: "application/pdf",
      }),
    ).toMatch("nicht unterstützt");
  });
});

describe("audio settings", () => {
  it("builds trim, volume and fade filters", () => {
    expect(buildAudioFilters(settings)).toBe(
      "atrim=start=5:end=15,asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:st=0:d=2,afade=t=out:st=7:d=3",
    );
  });

  it("adds denoising and declipping before volume and fades", () => {
    expect(
      buildAudioFilters({
        ...settings,
        noiseReduction: 12,
        declip: 10,
        fadeIn: 0,
        fadeOut: 0,
      }),
    ).toBe(
      "atrim=start=5:end=15,asetpts=PTS-STARTPTS,adeclip=t=11,afftdn=nr=12:nf=-50,volume=0.8",
    );
  });

  it("maps higher declip strength to more aggressive detection", () => {
    expect(
      buildAudioFilters({ ...settings, declip: 1 }),
    ).toContain("adeclip=t=20");
    expect(
      buildAudioFilters({ ...settings, declip: 20 }),
    ).toContain("adeclip=t=1");
  });

  it("limits fades to the selected duration", () => {
    expect(
      buildAudioFilters({
        ...settings,
        start: 0,
        end: 2,
        fadeIn: 5,
        fadeOut: 4,
      }),
    ).toBe(
      "atrim=start=0:end=2,asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:st=0:d=2,afade=t=out:st=0:d=2",
    );
  });

  it("validates the selected range and volume", () => {
    expect(validateAudioSettings(settings)).toBeNull();
    expect(
      validateAudioSettings({ ...settings, start: 15, end: 15 }),
    ).toMatch("hinter dem Start");
    expect(validateAudioSettings({ ...settings, volume: 201 })).toMatch(
      "zwischen 0 und 200",
    );
    expect(
      validateAudioSettings({ ...settings, noiseReduction: 21 }),
    ).toMatch("zwischen 0 und 20");
    expect(validateAudioSettings({ ...settings, declip: 21 })).toMatch(
      "zwischen 0 und 20",
    );
  });

  it("uses safe values for empty numeric inputs", () => {
    expect(clamp(Number.NaN, 0, 10)).toBe(0);
    expect(clamp(20, 0, 10)).toBe(10);
    expect(clamp(-2, 0, 10)).toBe(0);
  });
});

describe("output formats", () => {
  it.each([
    ["mp3", ["-c:a", "libmp3lame", "-b:a", "192k"]],
    ["wav", ["-c:a", "pcm_s16le"]],
    ["flac", ["-c:a", "flac"]],
    ["ogg", ["-c:a", "libvorbis", "-b:a", "192k"]],
    ["m4a", ["-c:a", "aac", "-b:a", "192k"]],
  ] as const)("builds arguments for %s", (format, expected) => {
    expect(buildOutputArguments({ ...settings, format })).toEqual(expected);
  });

  it("replaces only the final file extension", () => {
    expect(replaceFileExtension("my.song.final.mp3", "flac")).toBe(
      "my.song.final.flac",
    );
    expect(replaceFileExtension("audio", "ogg")).toBe("audio.ogg");
    expect(replaceFileExtension(".mp3", "flac")).toBe("audio.flac");
    expect(replaceFileExtension("a:b.mp3", "wav")).toBe("a-b.wav");
  });
});

describe("formatting", () => {
  it("formats byte sizes in German", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1536)).toBe("1,5 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5,0 MB");
  });

  it("formats durations including hours", () => {
    expect(formatTime(65)).toBe("1:05");
    expect(formatTime(3661)).toBe("1:01:01");
    expect(formatTime(Number.NaN)).toBe("0:00");
  });
});
