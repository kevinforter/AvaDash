"use client";

// Remembers the last landing-page section the user was viewing (by path),
// so the dashboard's Home button can return there instead of always
// landing on the top of the page. Backed by sessionStorage so it survives
// the dashboard/report round-trip but not a fresh tab.
const STORAGE_KEY = "ava-dash:last-section-path";

export function getLastSectionPath(): string {
  if (typeof window === "undefined") return "/";
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) || "/";
  } catch {
    return "/";
  }
}

export function setLastSectionPath(path: string) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, path);
  } catch {
    // sessionStorage unavailable (e.g. private mode) — fall back to "/"
  }
}
