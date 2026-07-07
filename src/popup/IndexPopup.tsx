import { useCallback, useEffect, useState } from "react"

import Toast from "~src/components/Toast"
import type { HistoryRecord, PopupStatus } from "~src/types"
import { COLORS } from "~src/utils/constants"
import { formatTimestamp } from "~src/utils/format"

function IndexPopup() {
  const [status, setStatus] = useState<PopupStatus>("idle")
  const [summary, setSummary] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [copied, setCopied] = useState(false)
  const [toast, setToast] = useState("")

  const [history, setHistory] = useState<HistoryRecord[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)

  const loadHistory = useCallback(async () => {
    const result = await chrome.storage.local.get("history")
    setHistory(result.history || [])
    setHistoryLoaded(true)
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const openOptions = () => chrome.runtime.openOptionsPage()
  const openHistoryPage = () =>
    chrome.tabs.create({ url: chrome.runtime.getURL("tabs/history.html") })

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const extractContentViaScripting = async (tabId: number): Promise<string> => {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const article =
          document.querySelector("article") ||
          document.querySelector("main") ||
          document.querySelector('[role="main"]')
        const source = (article || document.body).cloneNode(true) as HTMLElement
        const removeSelectors = [
          "script", "style", "noscript", "iframe", "svg",
          "nav", "header", "footer", "aside",
          ".sidebar", ".nav", ".footer", ".header",
          ".ad", ".ads", ".advertisement", ".ad-container",
          ".social", ".social-share", ".social-media",
          ".comments", ".comment", ".comment-list",
          ".menu", ".navbar", ".sidebar",
          "#sidebar", "#comments", "#footer"
        ]
        source.querySelectorAll(removeSelectors.join(",")).forEach((el) => el.remove())
        const text = source.textContent || ""
        return text
          .replace(/[\t\n\r]+/g, "\n")
          .replace(/\n{3,}/g, "\n\n")
          .replace(/^\s+|\s+$/gm, "")
          .trim()
          .slice(0, 100000)
      }
    })
    return results?.[0]?.result || ""
  }

  const handleSummarize = async () => {
    setStatus("extracting")
    setSummary("")
    setErrorMsg("")

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id) throw new Error("无法获取当前标签页")

      // Try content script first
      let content: string | undefined
      try {
        const contentRes = (await chrome.tabs.sendMessage(tab.id, {
          action: "getPageContent"
        })) as { content: string } | undefined
        content = contentRes?.content
      } catch {
        // Content script not available — inject inline
        content = await extractContentViaScripting(tab.id)
      }

      if (!content) throw new Error("无法获取页面内容")

      setStatus("summarizing")

      const summaryRes = (await chrome.runtime.sendMessage({
        action: "summarize",
        text: content,
        pageTitle: tab.title,
        pageUrl: tab.url
      })) as { summary?: string; error?: string }

      if (summaryRes?.error) throw new Error(summaryRes.error)
      if (!summaryRes?.summary) throw new Error("未能生成总结")

      setSummary(summaryRes.summary)
      setStatus("done")
      setToast("✅ 总结完成")
      setTimeout(() => setToast(""), 2000)
      await loadHistory()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "未知错误")
      setStatus("error")
    }
  }

  const recent = history.slice(0, 3)

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <div style={logoStyle}>
          <span style={{ fontSize: 20, marginRight: 8 }}>🤖</span>
          <span style={{ fontWeight: 700, fontSize: 16, color: COLORS.textPrimary }}>
            AI 页面总结
          </span>
        </div>
        <button onClick={openOptions} style={iconBtnStyle} title="设置">
          ⚙️
        </button>
      </div>

      {/* Main Action Button */}
      <button
        onClick={handleSummarize}
        disabled={status === "extracting" || status === "summarizing"}
        style={{
          ...mainBtnStyle,
          background: status === "error" ? COLORS.errorText : COLORS.primary,
          opacity: status === "extracting" || status === "summarizing" ? 0.6 : 1,
          cursor:
            status === "extracting" || status === "summarizing"
              ? "not-allowed"
              : "pointer"
        }}>
        {status === "extracting"
          ? "📖 正在提取页面内容..."
          : status === "summarizing"
            ? "🤖 AI 正在总结..."
            : "✨ 总结此页面"}
      </button>

      {/* Summary Result */}
      {status === "done" && summary && (
        <div style={resultCardStyle}>
          <div style={resultHeaderStyle}>
            <span style={resultLabelStyle}>📝 总结结果</span>
            <button onClick={handleCopy} style={copyBtnStyle}>
              {copied ? "✅ 已复制" : "📋 复制"}
            </button>
          </div>
          <div style={resultTextStyle}>{summary}</div>
        </div>
      )}

      {/* Error */}
      {status === "error" && <div style={errorCardStyle}>{errorMsg}</div>}

      {/* History */}
      <div style={dividerStyle} />

      <div>
        <div style={historyHeaderStyle}>
          <span style={historyTitleStyle}>📋 历史记录</span>
          {historyLoaded && history.length > 0 && (
            <button onClick={openHistoryPage} style={viewAllBtnStyle}>
              查看全部 →
            </button>
          )}
        </div>

        {!historyLoaded && <p style={emptyStyle}>加载中...</p>}
        {historyLoaded && history.length === 0 && (
          <p style={emptyStyle}>暂无历史记录</p>
        )}

        {historyLoaded && recent.length > 0 && (
          <div style={recentListStyle}>
            {recent.map((r) => (
              <div key={r.id} onClick={openHistoryPage} style={recentItemStyle}>
                <div style={recentItemTitleStyle}>{r.pageTitle}</div>
                <div style={recentItemTimeStyle}>{formatTimestamp(r.timestamp)}</div>
                <div style={recentItemSummaryStyle}>
                  {r.summary.slice(0, 100)}
                  {r.summary.length > 100 ? "..." : ""}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      {status === "idle" && (
        <p style={footerHintStyle}>
          点击按钮一键总结，摘要保存至
          <button onClick={openHistoryPage} style={linkBtnStyle}>
            历史记录
          </button>
        </p>
      )}

      {toast && <Toast message={toast} />}
    </div>
  )
}

const containerStyle: React.CSSProperties = {
  width: 380,
  padding: "16px 14px 12px",
  fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  color: COLORS.textPrimary,
  boxSizing: "border-box"
}

const headerStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 12
}

const logoStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center"
}

const iconBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  fontSize: 18,
  cursor: "pointer",
  padding: "4px 6px",
  borderRadius: 6,
  lineHeight: 1
}

const mainBtnStyle: React.CSSProperties = {
  width: "100%",
  color: COLORS.white,
  border: "none",
  borderRadius: 10,
  padding: "12px 0",
  fontSize: 15,
  fontWeight: 600,
  transition: "background .15s, opacity .15s",
  marginBottom: 10,
  letterSpacing: "0.01em"
}

const resultCardStyle: React.CSSProperties = {
  background: COLORS.surface,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 10,
  padding: 12,
  marginBottom: 4
}

const resultHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 8
}

const resultLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: COLORS.primary
}

const copyBtnStyle: React.CSSProperties = {
  background: COLORS.white,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 6,
  padding: "3px 10px",
  fontSize: 12,
  cursor: "pointer",
  color: COLORS.textSecondary
}

const resultTextStyle: React.CSSProperties = {
  fontSize: 13.5,
  lineHeight: 1.7,
  color: COLORS.textPrimary,
  whiteSpace: "pre-wrap",
  maxHeight: 300,
  overflowY: "auto"
}

const errorCardStyle: React.CSSProperties = {
  background: COLORS.errorBg,
  border: "1px solid #fecaca",
  borderRadius: 10,
  padding: 12,
  fontSize: 13,
  color: COLORS.errorText,
  marginBottom: 4,
  whiteSpace: "pre-wrap",
  lineHeight: 1.5
}

const dividerStyle: React.CSSProperties = {
  height: 1,
  background: COLORS.border,
  margin: "10px 0 10px"
}

const historyHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 10
}

const historyTitleStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: COLORS.textPrimary
}

const viewAllBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  fontSize: 13,
  cursor: "pointer",
  color: COLORS.primary,
  fontWeight: 600,
  padding: 0
}

const emptyStyle: React.CSSProperties = {
  textAlign: "center",
  color: COLORS.textTertiary,
  fontSize: 13,
  padding: "14px 0",
  margin: 0
}

const recentListStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 7
}

const recentItemStyle: React.CSSProperties = {
  background: COLORS.surface,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 8,
  padding: "9px 12px",
  cursor: "pointer",
  transition: "border-color .15s"
}

const recentItemTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: COLORS.textPrimary,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  marginBottom: 2
}

const recentItemTimeStyle: React.CSSProperties = {
  fontSize: 11,
  color: COLORS.textTertiary,
  marginBottom: 4
}

const recentItemSummaryStyle: React.CSSProperties = {
  fontSize: 12.5,
  color: COLORS.textSecondary,
  lineHeight: 1.5,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis"
}

const footerHintStyle: React.CSSProperties = {
  fontSize: 12,
  color: COLORS.textTertiary,
  textAlign: "center",
  marginTop: 14,
  marginBottom: 0
}

const linkBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: COLORS.primary,
  fontSize: 12,
  cursor: "pointer",
  fontWeight: 600,
  padding: 0,
  marginLeft: 3
}

export default IndexPopup
