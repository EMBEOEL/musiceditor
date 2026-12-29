import { FFmpeg } from "@ffmpeg/ffmpeg";
import {
  buildAudioFilters,
  buildOutputArguments,
  getFileExtension,
  getOutputFormat,
  replaceFileExtension,
} from "./audio";
import type { AudioSettings } from "./audio";
import { probeBrowserDuration } from "./media";

let ffmpegInstance: FFmpeg | null = null;
let loadingPromise: Promise<FFmpeg> | null = null;

async function loadFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance?.loaded) {
    return ffmpegInstance;
  }
  if (!loadingPromise) {
    const instance = new FFmpeg();
    const baseUrl = `${import.meta.env.BASE_URL}ffmpeg/`;
    loadingPromise = instance
      .load({
        coreURL: `${baseUrl}ffmpeg-core.js`,
        wasmURL: `${baseUrl}ffmpeg-core.wasm`,
      })
      .then(() => {
        ffmpegInstance = instance;
        return instance;
      })
      .catch((error: unknown) => {
        instance.terminate();
        loadingPromise = null;
        throw error;
      });
  }
  return loadingPromise;
}

async function deleteIfExists(instance: FFmpeg, path: string): Promise<void> {
  try {
    await instance.deleteFile(path);
  } catch {
    return;
  }
}

function safeExtension(fileName: string): string {
  return getFileExtension(fileName).replace(/[^a-z0-9]/g, "") || "audio";
}

export async function probeAudioDuration(file: File): Promise<number> {
  const browserDuration = await probeBrowserDuration(file);
  if (browserDuration !== null) {
    return browserDuration;
  }

  const instance = await loadFFmpeg();
  const id = crypto.randomUUID();
  const inputName = `probe-${id}.${safeExtension(file.name)}`;
  const outputName = `duration-${id}.txt`;

  try {
    await instance.writeFile(inputName, new Uint8Array(await file.arrayBuffer()));
    await instance.ffprobe([
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      inputName,
      "-o",
      outputName,
    ]);
    const data = await instance.readFile(outputName, "utf8");
    const text = typeof data === "string" ? data : new TextDecoder().decode(data);
    const duration = Number.parseFloat(text.trim());
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("Die Audiodauer ist ungültig.");
    }
    return duration;
  } finally {
    await Promise.all([
      deleteIfExists(instance, inputName),
      deleteIfExists(instance, outputName),
    ]);
  }
}

export interface ConversionResult {
  blob: Blob;
  fileName: string;
}

export async function convertAudio(
  file: File,
  settings: AudioSettings,
  onProgress: (progress: number) => void,
): Promise<ConversionResult> {
  const instance = await loadFFmpeg();
  const id = crypto.randomUUID();
  const inputName = `source-${id}.${safeExtension(file.name)}`;
  const outputName = `edited-${id}.${settings.format}`;
  const handleProgress = (event: { progress: number; time: number }) => {
    if (Number.isFinite(event.progress) && event.progress >= 0) {
      onProgress(Math.min(95, Math.max(5, event.progress * 100)));
    }
  };
  const logMessages: string[] = [];
  const handleLog = (event: { message: string }) => {
    logMessages.push(event.message);
    if (logMessages.length > 40) {
      logMessages.shift();
    }
  };

  instance.on("progress", handleProgress);
  instance.on("log", handleLog);
  try {
    onProgress(3);
    await instance.writeFile(inputName, new Uint8Array(await file.arrayBuffer()));
    const args = [
      "-i",
      inputName,
      "-vn",
      "-af",
      buildAudioFilters(settings),
      ...buildOutputArguments(settings),
      "-map_metadata",
      "0",
    ];
    if (settings.format === "m4a") {
      args.push("-movflags", "+faststart");
    }
    args.push(outputName);

    const exitCode = await instance.exec(args);
    if (exitCode !== 0) {
      const details = logMessages.slice(-5).join(" | ");
      throw new Error(
        `FFmpeg konnte die Audiodatei nicht konvertieren (Code ${exitCode}).${details ? ` Details: ${details}` : ""}`,
      );
    }
    const data = await instance.readFile(outputName);
    if (typeof data === "string") {
      throw new Error("Die konvertierte Datei ist ungültig.");
    }
    const bytes = new Uint8Array(data.byteLength);
    bytes.set(data);
    const blob = new Blob([bytes.buffer], {
      type: getOutputFormat(settings.format).mimeType,
    });
    onProgress(100);
    return {
      blob,
      fileName: replaceFileExtension(file.name, settings.format),
    };
  } finally {
    instance.off("progress", handleProgress);
    instance.off("log", handleLog);
    await Promise.all([
      deleteIfExists(instance, inputName),
      deleteIfExists(instance, outputName),
    ]);
  }
}
