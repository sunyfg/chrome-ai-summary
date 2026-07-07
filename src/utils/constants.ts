import type { ApiConfig } from "~src/types"

export const DEFAULT_API_CONFIG: ApiConfig = {
  apiEndpoint: "https://api.openai.com/v1/chat/completions",
  apiKey: "",
  model: "gpt-4o-mini",
  prompt: "请用中文总结以下网页内容，提取核心要点，保持简洁明了：\n\n{content}"
}
