import type { ApiConfig } from "~src/types"

export const DEFAULT_API_CONFIG: ApiConfig = {
  apiEndpoint: "https://api.openai.com/v1/chat/completions",
  apiKey: "",
  model: "gpt-4o-mini",
  prompt: "请用中文总结以下网页内容，提取核心要点，保持简洁明了：\n\n{content}"
}

export const COLORS = {
  primary: "#4f46e5",
  primaryHover: "#4338ca",
  white: "#fff",
  surface: "#f9fafb",
  textPrimary: "#111827",
  textSecondary: "#6b7280",
  textTertiary: "#9ca3af",
  border: "#e5e7eb",
  errorBg: "#fef2f2",
  errorText: "#dc2626",
  danger: "#ef4444",
  dangerHover: "#dc2626"
} as const
