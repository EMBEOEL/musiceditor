export const MAX_FILE_SIZE = 250 * 1024 * 1024;

export const INPUT_EXTENSIONS = [
  "mp3",
  "wav",
  "flac",
  "ogg",
  "oga",
  "m4a",
  "aac",
  "opus",
  "wma",
  "aiff",
  "aif",
] as const;

export const ACCEPT_ATTRIBUTE = `${INPUT_EXTENSIONS.map((extension) => `.${extension}`).join(",")},audio/*`;

export const OUTPUT_FORMATS = [
  {
    id: "mp3",
    label: "MP3",
    description: "Universell",
    mimeType: "audio/mpeg",
    bitrates: [128, 192, 256, 320],
    defaultBitrate: 192,
  },
  {
    id: "wav",
    label: "WAV",
    description: "Unkomprimiert",
    mimeType: "audio/wav",
    bitrates: [],
    defaultBitrate: 0,
  },
  {
    id: "flac",
    label: "FLAC",
    description: "Verlustfrei",
    mimeType: "audio/flac",
    bitrates: [],
    defaultBitrate: 0,
  },
  {
    id: "ogg",
    label: "OGG",
    description: "Open Source",
    mimeType: "audio/ogg",
    bitrates: [96, 128, 192, 256, 320],
    defaultBitrate: 192,
  },
  {
    id: "m4a",
    label: "M4A",
    description: "Apple / AAC",
    mimeType: "audio/mp4",
    bitrates: [128, 192, 256, 320],
    defaultBitrate: 192,
  },
] as const;

export type OutputFormat = (typeof OUTPUT_FORMATS)[number]["id"];

export interface AudioSettings {
  start: number;
  end: number;
  volume: number;
  fadeIn: number;
  fadeOut: number;
  noiseReduction: number;
  declip: number;
  format: OutputFormat;
  bitrate: number;
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts.at(-1) ?? "" : "";
}

export function getOutputFormat(format: OutputFormat) {
  return OUTPUT_FORMATS.find((item) => item.id === format) ?? OUTPUT_FORMATS[0];
}

export function validateAudioFile(
  file: Pick<File, "name" | "size" | "type">,
): string | null {
  if (file.size <= 0) {
    return "Die ausgewählte Datei ist leer.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "Die Datei ist größer als 250 MB. Bitte wähle eine kleinere Audiodatei.";
  }
  const extension = getFileExtension(file.name);
  const isSupported =
    INPUT_EXTENSIONS.includes(extension as (typeof INPUT_EXTENSIONS)[number]) ||
    file.type.startsWith("audio/");
  if (!isSupported) {
    return "Dieses Dateiformat wird nicht unterstützt. Bitte wähle eine Audiodatei.";
  }
  return null;
}

export function validateAudioSettings(settings: AudioSettings): string | null {
  const values = [
    settings.start,
    settings.end,
    settings.volume,
    settings.fadeIn,
    settings.fadeOut,
    settings.noiseReduction,
    settings.declip,
    settings.bitrate,
  ];
  if (values.some((value) => !Number.isFinite(value))) {
    return "Bitte prüfe deine Eingaben.";
  }
  if (settings.start < 0 || settings.end <= settings.start) {
    return "Das Ende muss hinter dem Start liegen.";
  }
  if (settings.volume < 0 || settings.volume > 200) {
    return "Die Lautstärke muss zwischen 0 und 200 % liegen.";
  }
  if (settings.fadeIn < 0 || settings.fadeOut < 0) {
    return "Fade-Zeiten dürfen nicht negativ sein.";
  }
  if (settings.noiseReduction < 0 || settings.noiseReduction > 20) {
    return "Die Rauschunterdrückung muss zwischen 0 und 20 liegen.";
  }
  if (settings.declip < 0 || settings.declip > 20) {
    return "Die Übersteuerungskorrektur muss zwischen 0 und 20 liegen.";
  }
  return null;
}

function formatFilterNumber(value: number): string {
  return String(Number(value.toFixed(3)));
}

export function buildAudioFilters(settings: AudioSettings): string {
  const duration = Math.max(0, settings.end - settings.start);
  const fadeIn = Math.min(Math.max(0, settings.fadeIn), duration);
  const fadeOut = Math.min(Math.max(0, settings.fadeOut), duration);
  const filters = [
    `atrim=start=${formatFilterNumber(settings.start)}:end=${formatFilterNumber(settings.end)}`,
    "asetpts=PTS-STARTPTS",
  ];

  if (settings.declip > 0) {
    const threshold = Math.max(1, 21 - settings.declip);
    filters.push(`adeclip=t=${formatFilterNumber(threshold)}`);
  }
  if (settings.noiseReduction > 0) {
    filters.push(
      `afftdn=nr=${formatFilterNumber(settings.noiseReduction)}:nf=-50`,
    );
  }
  filters.push(`volume=${formatFilterNumber(settings.volume / 100)}`);

  if (fadeIn > 0) {
    filters.push(`afade=t=in:st=0:d=${formatFilterNumber(fadeIn)}`);
  }
  if (fadeOut > 0) {
    const fadeOutStart = Math.max(0, duration - fadeOut);
    filters.push(
      `afade=t=out:st=${formatFilterNumber(fadeOutStart)}:d=${formatFilterNumber(fadeOut)}`,
    );
  }

  return filters.join(",");
}

export function buildOutputArguments(settings: AudioSettings): string[] {
  switch (settings.format) {
    case "wav":
      return ["-c:a", "pcm_s16le"];
    case "flac":
      return ["-c:a", "flac"];
    case "ogg":
      return ["-c:a", "libvorbis", "-b:a", `${settings.bitrate}k`];
    case "m4a":
      return ["-c:a", "aac", "-b:a", `${settings.bitrate}k`];
    case "mp3":
      return ["-c:a", "libmp3lame", "-b:a", `${settings.bitrate}k`];
  }
}

export function replaceFileExtension(fileName: string, extension: string): string {
  const safeName = fileName.replace(/[\\/:*?"<>|]/g, "-");
  const dotIndex = safeName.lastIndexOf(".");
  const baseName = dotIndex >= 0 ? safeName.slice(0, dotIndex) : safeName;
  return `${baseName || "audio"}.${extension}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB"];
  const unitIndex = Math.max(
    0,
    Math.min(
      Math.floor(Math.log(bytes) / Math.log(1024)),
      units.length - 1,
    ),
  );
  const value = bytes / 1024 ** unitIndex;
  const formatted = value.toFixed(unitIndex === 0 ? 0 : 1).replace(".", ",");
  return `${formatted} ${units[unitIndex]}`;
}

export function formatTime(value: number): string {
  const seconds = Math.max(0, Number.isFinite(value) ? value : 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export function clamp(value: number, minimum: number, maximum: number): number {
  if (Number.isNaN(value)) {
    return minimum;
  }
  return Math.min(Math.max(value, minimum), maximum);
}
