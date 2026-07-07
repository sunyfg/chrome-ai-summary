interface ApiConfig {
  apiEndpoint: string
  apiKey: string
  model: string
  prompt: string
}

const DEFAULT_CONFIG: ApiConfig = {
  apiEndpoint: "https://api.openai.com/v1/chat/completions",
  apiKey: "",
  model: "gpt-4o-mini",
  prompt: "请用中文总结以下网页内容，提取核心要点，保持简洁明了：\n\n{content}"
}

// Listen for summarize requests from popup
chrome.runtime.onMessage.addListener((
  message: { action: string; text?: string; config?: Partial<ApiConfig> },
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: Record<string, unknown>) => void
) => {
  if (message.action === "summarize" && message.text) {
    handleSummarize(message.text, message.config)
      .then(sendResponse)
      .catch((err: Error) => sendResponse({ error: err.message }))
    return true // Async response
  }
})

async function handleSummarize(
  text: string,
  configOverride?: Partial<ApiConfig>
): Promise<{ summary: string }> {
  // 1. Try Chrome built-in AI
  const chromeSummary = await tryChromeBuiltInAI(text)
  if (chromeSummary !== null) {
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
    apiEndpoint: stored.apiEndpoint || DEFAULT_CONFIG.apiEndpoint,
    apiKey: stored.apiKey || DEFAULT_CONFIG.apiKey,
    model: stored.model || DEFAULT_CONFIG.model,
    prompt: stored.prompt || DEFAULT_CONFIG.prompt,
    ...configOverride
  }

  if (!config.apiKey) {
    return {
      summary:
        "⚠️ 未配置 API Key\n\n请点击「设置」按钮，在弹出页面中填入 API Key 后重试。\n\n支持任何 OpenAI 兼容接口（如 OpenAI、DeepSeek、通义千问等）。"
    }
  }

  // 3. Call the API
  const summary = await callAIAPI(text, config)
  return { summary }
}

/** Try Chrome's built-in experimental summarization API */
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

/** Call an OpenAI-compatible chat completion API */
async function callAIAPI(text: string, config: ApiConfig): Promise<string> {
  const endpoint = config.apiEndpoint.replace(/\/+$/, "") // Trim trailing slash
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
