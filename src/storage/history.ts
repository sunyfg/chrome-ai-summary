import type { HistoryRecord } from "~src/types"

const STORAGE_KEY = "history"
const MAX_ITEMS = 200

export async function loadHistory(): Promise<HistoryRecord[]> {
  const result = await chrome.storage.local.get(STORAGE_KEY)
  return result.history || []
}

export async function addHistory(
  pageTitle: string,
  pageUrl: string,
  summary: string
): Promise<void> {
  const record: HistoryRecord = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    pageTitle,
    pageUrl,
    summary,
    timestamp: Date.now()
  }

  const history = await loadHistory()
  history.unshift(record)
  if (history.length > MAX_ITEMS) {
    history.length = MAX_ITEMS
  }
  await chrome.storage.local.set({ [STORAGE_KEY]: history })
}

export async function deleteHistory(id: string): Promise<void> {
  const history = await loadHistory()
  const updated = history.filter((r) => r.id !== id)
  await chrome.storage.local.set({ [STORAGE_KEY]: updated })
}

export async function clearHistory(): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: [] })
}
