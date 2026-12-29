export function getErrorDetails(cause: unknown): string {
  const message =
    cause instanceof Error
      ? cause.message
      : typeof cause === "string"
        ? cause
        : "";
  const normalized = message.trim();
  if (!normalized) {
    return "Keine weiteren Details verfügbar.";
  }
  return normalized.length > 500
    ? `${normalized.slice(0, 500)}…`
    : normalized;
}
