/**
 * localStorage that never throws. The browser throws when site data is
 * blocked (SecurityError, even on read) or storage is full
 * (QuotaExceededError). Settings and progress are nice to keep, never worth
 * breaking the page for: a failed read acts like nothing was saved and a
 * failed write is dropped.
 */

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Not saved; the page keeps working with the value in memory.
  }
}

export function removeStorage(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to clean up if storage can't be reached.
  }
}
