import type { ApiConfig } from "~src/types"
import { DEFAULT_API_CONFIG } from "~src/utils/constants"

export async function loadSettings(): Promise<ApiConfig> {
  const result = await chrome.storage.sync.get([
    "apiEndpoint",
    "apiKey",
    "model",
    "prompt"
  ])
  return {
    apiEndpoint: result.apiEndpoint || DEFAULT_API_CONFIG.apiEndpoint,
    apiKey: result.apiKey || DEFAULT_API_CONFIG.apiKey,
    model: result.model || DEFAULT_API_CONFIG.model,
    prompt: result.prompt || DEFAULT_API_CONFIG.prompt
  }
}

export async function saveSettings(config: ApiConfig): Promise<void> {
  await chrome.storage.sync.set({
    apiEndpoint: config.apiEndpoint,
    apiKey: config.apiKey,
    model: config.model,
    prompt: config.prompt
  })
}
