const KEY = 'exposureiq_history'
const MAX = 5

export function saveToHistory(entry) {
  // Remove any existing entries for the same scanId OR the same domain to prevent duplicates
  const existing = getHistory().filter(e => e.scanId !== entry.scanId && e.domain !== entry.domain)
  const updated = [entry, ...existing].slice(0, MAX)
  try { localStorage.setItem(KEY, JSON.stringify(updated)) } catch { }
}

export function getHistory() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
