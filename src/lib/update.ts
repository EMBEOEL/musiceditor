import packageInfo from "../../package.json";

export const APP_VERSION = packageInfo.version;
export const RELEASES_URL =
  "https://github.com/EMBEOEL/musiceditor/releases";

const LATEST_RELEASE_URL =
  "https://api.github.com/repos/EMBEOEL/musiceditor/releases/latest";

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string | null;
  updateAvailable: boolean;
  releaseUrl: string;
}

interface GitHubRelease {
  tag_name?: string;
  html_url?: string;
}

export function normalizeVersion(version: string): string {
  return version.trim().replace(/^v/i, "");
}

function versionParts(version: string): number[] {
  return normalizeVersion(version)
    .split("-")[0]
    .split(".")
    .map((part) => Number.parseInt(part, 10) || 0);
}

export function compareVersions(first: string, second: string): number {
  const firstParts = versionParts(first);
  const secondParts = versionParts(second);
  const length = Math.max(firstParts.length, secondParts.length);

  for (let index = 0; index < length; index += 1) {
    const difference = (firstParts[index] ?? 0) - (secondParts[index] ?? 0);
    if (difference !== 0) {
      return Math.sign(difference);
    }
  }
  return 0;
}

export async function checkForUpdates(): Promise<UpdateInfo> {
  const response = await fetch(LATEST_RELEASE_URL, {
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(10000),
  });

  if (response.status === 404) {
    return {
      currentVersion: APP_VERSION,
      latestVersion: null,
      updateAvailable: false,
      releaseUrl: RELEASES_URL,
    };
  }
  if (!response.ok) {
    throw new Error(`Update-Server antwortet mit Status ${response.status}.`);
  }

  const release = (await response.json()) as GitHubRelease;
  if (!release.tag_name) {
    throw new Error("Die Release-Version fehlt in der Server-Antwort.");
  }
  const latestVersion = normalizeVersion(release.tag_name);
  return {
    currentVersion: APP_VERSION,
    latestVersion,
    updateAvailable: compareVersions(latestVersion, APP_VERSION) > 0,
    releaseUrl: release.html_url ?? RELEASES_URL,
  };
}
