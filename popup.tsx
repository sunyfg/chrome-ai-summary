import { useEffect, useState } from "react"

type Status = "idle" | "extracting" | "summarizing" | "done" | "error"

function IndexPopup() {
  const [status, setStatus] = useState<Status>("idle")
  const [summary, setSummary] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [showSettings, setShowSettings] = useState(false)

  // Settings state (loaded from sync storage)
  const [apiEndpoint, setApiEndpoint] = useState("https://api.openai.com/v1/chat/completions")
  const [apiKey, setApiKey] = useState("")
  const [model, setModel] = useState("gpt-4o-mini")
  const [prompt, setPrompt] = useState("请用中文总结以下网页内容，提取核心要点，保持简洁明了：\n\n{content}")
  const [copied, setCopied] = useState(false)

  // Load settings on mount
  useEffect(() => {
    chrome.storage.sync
      .get(["apiEndpoint", "apiKey", "model", "prompt"])
      .then((result) => {
        if (result.apiEndpoint) setApiEndpoint(result.apiEndpoint)
        if (result.apiKey) setApiKey(result.apiKey)
        if (result.model) setModel(result.model)
        if (result.prompt) setPrompt(result.prompt)
      })
  }, [])

  // Save settings
  const saveSettings = () => {
    chrome.storage.sync.set({ apiEndpoint, apiKey, model, prompt })
  }

  const handleSummarize = async () => {
    setStatus("extracting")
    setSummary("")
    setErrorMsg("")

    try {
      // 1. Get current active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id) throw new Error("无法获取当前标签页")

      // 2. Request page content from content script
      const contentRes = await chrome.tabs.sendMessage(
        tab.id,
        { action: "getPageContent" }
      ) as { content: string } | undefined
      if (!contentRes?.content) throw new Error("无法获取页面内容")

      setStatus("summarizing")

      // 3. Send to background for summarization
      const summaryRes = await chrome.runtime.sendMessage({
        action: "summarize",
        text: contentRes.content
      }) as { summary?: string; error?: string }

      if (summaryRes?.error) throw new Error(summaryRes.error)
      if (!summaryRes?.summary) throw new Error("未能生成总结")

      setSummary(summaryRes.summary)
      setStatus("done")
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "未知错误")
      setStatus("error")
    }
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const statusButtonLabel = () => {
    switch (status) {
      case "extracting":
        return "📖 正在提取页面内容..."
      case "summarizing":
        return "🤖 AI 正在总结..."
      default:
        return "✨ 总结此页面"
    }
  }

  return (
    <div style={{ width: 420, minHeight: 300, padding: 20, fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#1a1a1a" }}>
          AI 页面总结
        </h1>
        <button
          onClick={() => setShowSettings(!showSettings)}
          style={{
            background: "none",
            border: "1px solid #ddd",
            borderRadius: 6,
            padding: "4px 10px",
            cursor: "pointer",
            fontSize: 13,
            color: "#666"
          }}>
          {showSettings ? "完成" : "设置"}
        </button>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div
          style={{
            background: "#f8f9fa",
            borderRadius: 8,
            padding: 14,
            marginBottom: 14,
            fontSize: 13,
            display: "flex",
            flexDirection: "column",
            gap: 10
          }}>
          <div>
            <label style={{ display: "block", marginBottom: 3, fontWeight: 600, color: "#333" }}>
              API 地址
            </label>
            <input
              value={apiEndpoint}
              onChange={(e) => setApiEndpoint(e.target.value)}
              placeholder="https://api.openai.com/v1/chat/completions"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: 3, fontWeight: 600, color: "#333" }}>
              API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              style={inputStyle}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: 3, fontWeight: 600, color: "#333" }}>
              模型
            </label>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="gpt-4o-mini"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: 3, fontWeight: 600, color: "#333" }}>
              提示词（使用 {`{content}`} 占位）
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </div>
          <button
            onClick={saveSettings}
            style={{
              background: "#4f46e5",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              padding: "8px 0",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 13
            }}>
            保存设置
          </button>
        </div>
      )}

      {/* Main action */}
      <button
        onClick={handleSummarize}
        disabled={status === "extracting" || status === "summarizing"}
        style={{
          width: "100%",
          background: status === "error" ? "#dc2626" : "#4f46e5",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "12px 0",
          fontSize: 15,
          fontWeight: 600,
          cursor: (status === "extracting" || status === "summarizing") ? "not-allowed" : "pointer",
          opacity: (status === "extracting" || status === "summarizing") ? 0.7 : 1,
          transition: "opacity 0.2s",
          marginBottom: 14
        }}>
        {statusButtonLabel()}
      </button>

      {/* Error */}
      {status === "error" && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 8,
            padding: 12,
            fontSize: 13,
            color: "#b91c1c",
            marginBottom: 14,
            whiteSpace: "pre-wrap",
            lineHeight: 1.5
          }}>
          {errorMsg}
        </div>
      )}

      {/* Summary result */}
      {summary && (
        <div style={{ position: "relative" }}>
          <div
            style={{
              background: "#f9fafb",
              borderRadius: 8,
              border: "1px solid #e5e7eb",
              padding: 14,
              fontSize: 14,
              lineHeight: 1.7,
              color: "#1f2937",
              whiteSpace: "pre-wrap",
              maxHeight: 500,
              overflowY: "auto"
            }}>
            {summary}
          </div>
          <button
            onClick={handleCopy}
            style={{
              position: "absolute",
              top: 8,
              right: 8,
              background: "#fff",
              border: "1px solid #d1d5db",
              borderRadius: 5,
              padding: "3px 8px",
              fontSize: 12,
              cursor: "pointer",
              color: copied ? "#059669" : "#6b7280"
            }}>
            {copied ? "已复制 ✓" : "复制"}
          </button>
        </div>
      )}

      {/* Footer hint */}
      {status === "idle" && (
        <p style={{ fontSize: 12, color: "#9ca3af", textAlign: "center", marginTop: 20 }}>
          {apiKey
            ? "点击按钮一键总结当前页面"
            : "请先点击「设置」配置 API Key（支持 OpenAI / DeepSeek / 通义千问）"}
        </p>
      )}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "7px 10px",
  border: "1px solid #d1d5db",
  borderRadius: 5,
  fontSize: 13,
  outline: "none",
  boxSizing: "border-box"
}

export default IndexPopup
