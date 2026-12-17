const UUID_PATTERN = /\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/gi;

/** Prevent internal database identifiers from appearing as user-facing labels. */
export function displaySafe(value: unknown, fallback = "—") {
  if (value == null) return fallback;
  const label = String(value)
    .replace(UUID_PATTERN, "")
    .replace(/\s+/g, " ")
    .replace(/(?:\s*[·|,/]\s*){2,}/g, " · ")
    .replace(/^[\s·|,/]+|[\s·|,/]+$/g, "")
    .trim();
  return label || fallback;
}
