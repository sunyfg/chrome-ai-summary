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
