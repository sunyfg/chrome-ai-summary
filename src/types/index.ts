export interface HistoryRecord {
  id: string
  pageTitle: string
  pageUrl: string
  summary: string
  timestamp: number
}

export interface ApiConfig {
  apiEndpoint: string
  apiKey: string
  model: string
  prompt: string
}

export type PopupStatus = "idle" | "extracting" | "summarizing" | "done" | "error"

export interface PendingSummary {
  tabId: number
  tabUrl: string
  pageTitle: string
  status: "extracting" | "summarizing"
  startedAt: number
}

export interface SummaryResult {
  tabUrl: string
  pageTitle: string
  summary: string
  error?: string
  completedAt: number
}
