// Small wrapper around localStorage so the app works offline and
// the persistence layer can be replaced or mocked in tests.

const KEY_PREFIX = 'smartpantry:'

export function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

// US-10: deletes everything SmartPantry saved on this device.
export function clearAllState() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(KEY_PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Storage unavailable: there is nothing saved to delete.
  }
}

export function saveState(key, value) {
  try {
    localStorage.setItem(KEY_PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage may be full or unavailable (e.g. private mode); the app keeps working in memory.
  }
}
