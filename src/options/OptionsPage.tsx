import { useEffect, useState } from "react"

import { DEFAULT_API_CONFIG } from "~src/utils/constants"

function OptionsPage() {
  const [apiEndpoint, setApiEndpoint] = useState(DEFAULT_API_CONFIG.apiEndpoint)
  const [apiKey, setApiKey] = useState("")
  const [model, setModel] = useState(DEFAULT_API_CONFIG.model)
  const [prompt, setPrompt] = useState(DEFAULT_API_CONFIG.prompt)
  const [saved, setSaved] = useState(false)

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

  const handleSave = () => {
    chrome.storage.sync.set({ apiEndpoint, apiKey, model, prompt })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>⚙️ AI 页面总结 - 设置</h1>
        <p style={descStyle}>
          配置 AI 接口参数。支持任何 OpenAI 兼容接口（OpenAI / DeepSeek /
          通义千问等）。
        </p>

        <SectionLabel>① API 接口配置</SectionLabel>
        <div style={fieldStyle}>
          <label style={labelStyle}>API 地址</label>
          <input
            value={apiEndpoint}
            onChange={(e) => setApiEndpoint(e.target.value)}
            placeholder="https://api.openai.com/v1/chat/completions"
            style={inputStyle}
          />
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            style={inputStyle}
          />
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>模型</label>
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="gpt-4o-mini"
            style={inputStyle}
          />
        </div>

        <SectionLabel>② 提示词模板</SectionLabel>
        <div style={fieldStyle}>
          <label style={labelStyle}>
            提示词（使用 <code>{`{content}`}</code> 占位页面内容）
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            style={{ ...inputStyle, resize: "vertical", fontFamily: "monospace" }}
          />
        </div>

        <button onClick={handleSave} style={saveBtnStyle}>
          {saved ? "✅ 已保存" : "💾 保存设置"}
        </button>
      </div>
    </div>
  )
}

const pageStyle: React.CSSProperties = {
  minHeight: "100vh",
  background: "#f3f4f6",
  display: "flex",
  justifyContent: "center",
  padding: "40px 16px",
  fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif"
}

const cardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 560,
  background: "#fff",
  borderRadius: 12,
  boxShadow: "0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.06)",
  padding: "32px 28px",
  alignSelf: "flex-start"
}

const titleStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 700,
  margin: "0 0 6px",
  color: "#111827"
}

const descStyle: React.CSSProperties = {
  fontSize: 14,
  color: "#6b7280",
  margin: "0 0 24px",
  lineHeight: 1.5
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p
      style={{
        fontSize: 13,
        fontWeight: 600,
        color: "#4f46e5",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
        margin: "20px 0 12px"
      }}>
      {children}
    </p>
  )
}

const fieldStyle: React.CSSProperties = {
  marginBottom: 14
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 13,
  fontWeight: 600,
  color: "#374151",
  marginBottom: 5
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "9px 12px",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  fontSize: 14,
  outline: "none",
  boxSizing: "border-box",
  transition: "border-color .15s"
}

const saveBtnStyle: React.CSSProperties = {
  width: "100%",
  marginTop: 8,
  padding: "11px 0",
  background: "#4f46e5",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  fontSize: 15,
  fontWeight: 600,
  cursor: "pointer",
  transition: "background .15s"
}

export default OptionsPage
