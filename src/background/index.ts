import { addHistory } from "~src/storage/history"
import type { ApiConfig } from "~src/types"
import { DEFAULT_API_CONFIG } from "~src/utils/constants"

/* ===== Message listener ===== */

interface SummarizeMessage {
  action: "summarize"
  text: string
  pageTitle?: string
  pageUrl?: string
  config?: Partial<ApiConfig>
}

chrome.runtime.onMessage.addListener((
  message: SummarizeMessage,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: Record<string, unknown>) => void
) => {
  if (message.action === "summarize" && message.text) {
    handleSummarize(message.text, message.pageTitle, message.pageUrl, message.config)
      .then(sendResponse)
      .catch((err: Error) => sendResponse({ error: err.message }))
    return true
  }
})

async function handleSummarize(
  text: string,
  pageTitle?: string,
  pageUrl?: string,
  configOverride?: Partial<ApiConfig>
): Promise<{ summary: string }> {
  // 1. Try Chrome built-in AI
  const chromeSummary = await tryChromeBuiltInAI(text)
  if (chromeSummary !== null) {
    await addHistory(pageTitle || "未知页面", pageUrl || "", chromeSummary)
    await saveResult({ pageTitle, pageUrl: pageUrl || "", summary: chromeSummary })
    return { summary: chromeSummary }
  }

  // 2. Load config from storage + overrides
  const stored = await chrome.storage.sync.get([
    "apiEndpoint",
    "apiKey",
    "model",
    "prompt"
  ])

  const config: ApiConfig = {
    apiEndpoint: stored.apiEndpoint || DEFAULT_API_CONFIG.apiEndpoint,
    apiKey: stored.apiKey || DEFAULT_API_CONFIG.apiKey,
    model: stored.model || DEFAULT_API_CONFIG.model,
    prompt: stored.prompt || DEFAULT_API_CONFIG.prompt,
    ...configOverride
  }

  if (!config.apiKey) {
    const msg =
      "⚠️ 未配置 API Key\n\n请点击齿轮图标 →「设置」，在选项页中填入 API Key 后重试。\n\n支持任何 OpenAI 兼容接口（如 OpenAI、DeepSeek、通义千问等）。"
    await saveResult({ pageTitle, pageUrl: pageUrl || "", summary: msg })
    return { summary: msg }
  }

  // 3. Call the API
  const summary = await callAIAPI(text, config)

  // 4. Save to history
  await addHistory(pageTitle || "未知页面", pageUrl || "", summary)
  await saveResult({ pageTitle, pageUrl: pageUrl || "", summary })

  return { summary }
}

async function saveResult(params: {
  pageTitle?: string
  pageUrl: string
  summary: string
  error?: string
}): Promise<void> {
  await chrome.storage.local.set({
    summaryResult: {
      tabUrl: params.pageUrl,
      pageTitle: params.pageTitle || "未知页面",
      summary: params.summary,
      error: params.error,
      completedAt: Date.now()
    },
    pendingSummary: undefined
  })
}

/* ===== Chrome built-in AI (experimental) ===== */

async function tryChromeBuiltInAI(text: string): Promise<string | null> {
  try {
    const chromeAI = (chrome as any).aiOriginTrial?.summarizer
    if (typeof chromeAI?.create === "function") {
      const summarizer = await chromeAI.create()
      return await summarizer.summarize(text.slice(0, 30000))
    }
    const windowAI = (window as any).ai?.summarizer
    if (typeof windowAI?.create === "function") {
      const summarizer = await windowAI.create()
      return await summarizer.summarize(text.slice(0, 30000))
    }
  } catch {
    // Chrome AI not available — fall through to API
  }
  return null
}

/* ===== OpenAI-compatible API call ===== */

async function callAIAPI(text: string, config: ApiConfig): Promise<string> {
  const endpoint = config.apiEndpoint.replace(/\/+$/, "")
  const prompt = config.prompt.replace("{content}", text.slice(0, 80000))

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 2048,
      temperature: 0.3
    })
  })

  if (!response.ok) {
    const errBody = await response.text().catch(() => "")
    throw new Error(`API 请求失败 (${response.status}): ${errBody.slice(0, 200)}`)
  }

  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content
  if (!content) {
    throw new Error("API 返回了空结果")
  }
  return content
}

export {}
