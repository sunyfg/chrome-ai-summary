import { useCallback, useEffect, useRef, useState } from "react"
import { Copy, History, Plus, Settings, Sparkles } from "lucide-react"

import { Button } from "~src/components/ui/button"
import { Card, CardContent } from "~src/components/ui/card"
import { Separator } from "~src/components/ui/separator"
import { Toaster } from "~src/components/ui/toaster"
import { toast } from "~src/hooks/use-toast"
import type { HistoryRecord, PendingSummary, PopupStatus, SummaryResult } from "~src/types"
import { formatTimestamp } from "~src/utils/format"

const PENDING_KEY = "pendingSummary"
const RESULT_KEY = "summaryResult"

function IndexPopup() {
  const [status, setStatus] = useState<PopupStatus>("idle")
  const [summary, setSummary] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [copied, setCopied] = useState(false)
  const [recovering, setRecovering] = useState(true) // true while restoring on mount

  const [history, setHistory] = useState<HistoryRecord[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  /* ---------- mount: recover pending / completed state ---------- */

  useEffect(() => {
    ;(async () => {
      const currentTab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0]
      const currentUrl = currentTab?.url
      const currentId = currentTab?.id
      if (!currentUrl || !currentId) {
        setRecovering(false)
        return
      }

      const storage = await chrome.storage.local.get([PENDING_KEY, RESULT_KEY])
      const pending = storage[PENDING_KEY] as PendingSummary | undefined
      const result = storage[RESULT_KEY] as SummaryResult | undefined

      // Case 1: a completed result for this tab exists
      if (result && urlsMatch(result.tabUrl, currentUrl)) {
        if (result.error) {
          setErrorMsg(result.error)
          setStatus("error")
        } else {
          setSummary(result.summary)
          setStatus("done")
        }
        // Clear the result so it doesn't show again
        await chrome.storage.local.remove(RESULT_KEY)
      }
      // Case 2: a pending summary for this tab exists
      else if (pending && currentId === pending.tabId && urlsMatch(pending.tabUrl, currentUrl)) {
        setStatus(pending.status)
        setRecovering(false)
        return // skip the recovering=false below — polling will set it later
      }
      // Case 3: stale pending/result — clean up
      else {
        if (pending) await chrome.storage.local.remove(PENDING_KEY)
        if (result) await chrome.storage.local.remove(RESULT_KEY)
      }

      setRecovering(false)
    })()
  }, [])

  /* ---------- poll for summaryResult while in flight ---------- */

  useEffect(() => {
    if (status !== "extracting" && status !== "summarizing") {
      if (pollRef.current) {
        clearInterval(pollRef.current)
        pollRef.current = null
      }
      return
    }

    pollRef.current = setInterval(async () => {
      const storage = await chrome.storage.local.get(RESULT_KEY)
      const result = storage[RESULT_KEY] as SummaryResult | undefined
      if (!result) return

      const currentTab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0]
      if (!currentTab?.url || !urlsMatch(result.tabUrl, currentTab.url)) return

      clearInterval(pollRef.current!)
      pollRef.current = null
      await chrome.storage.local.remove(RESULT_KEY)

      if (result.error) {
        setErrorMsg(result.error)
        setStatus("error")
      } else {
        setSummary(result.summary)
        setStatus("done")
      }
      setRecovering(false)
      await loadHistory()
    }, 600)

    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [status])

  /* ---------- helpers ---------- */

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

  const persistPending = async (
    tabId: number,
    tabUrl: string,
    pageTitle: string | undefined,
    s: "extracting" | "summarizing"
  ) => {
    const pending: PendingSummary = {
      tabId,
      tabUrl,
      pageTitle: pageTitle || "",
      status: s,
      startedAt: Date.now()
    }
    await chrome.storage.local.set({ [PENDING_KEY]: pending })
  }

  const clearPending = async () => {
    await chrome.storage.local.remove(PENDING_KEY)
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
      if (!tab?.id || !tab.url) throw new Error("无法获取当前标签页")

      await persistPending(tab.id, tab.url, tab.title, "extracting")

      // Try content script first
      let content: string | undefined
      try {
        const contentRes = (await chrome.tabs.sendMessage(tab.id, {
          action: "getPageContent"
        })) as { content: string } | undefined
        content = contentRes?.content
      } catch {
        content = await extractContentViaScripting(tab.id)
      }

      if (!content) throw new Error("无法获取页面内容")

      setStatus("summarizing")
      await persistPending(tab.id, tab.url, tab.title, "summarizing")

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
      await clearPending()
      toast({ content: "总结完成" })
      await loadHistory()
    } catch (err) {
      const msg = err instanceof Error ? err.message : "未知错误"
      setErrorMsg(msg)
      setStatus("error")
      await clearPending()
    }
  }

  const recent = history.slice(0, 3)
  const isLoading = status === "extracting" || status === "summarizing"

  /* ---------- render ---------- */

  if (recovering) {
    return (
      <div className="w-[380px] p-4 bg-white flex items-center justify-center min-h-[200px]">
        <p className="text-sm text-muted-foreground">加载中...</p>
      </div>
    )
  }

  return (
    <div className="w-[380px] p-4 bg-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-foreground" />
          <span className="font-semibold text-base tracking-tight">
            AI 页面总结
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={openOptions}
          className="h-8 w-8"
          title="设置">
          <Settings className="h-4 w-4" />
        </Button>
      </div>

      {/* Main Action Button */}
      <Button
        className="w-full gap-2 mb-3 h-11 text-base font-medium"
        onClick={handleSummarize}
        disabled={isLoading}>
        {status === "extracting" ? (
          <>
            <Plus className="h-4 w-4 animate-spin" />
            正在提取页面内容...
          </>
        ) : status === "summarizing" ? (
          <>
            <Sparkles className="h-4 w-4 animate-pulse" />
            AI 正在总结...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            总结此页面
          </>
        )}
      </Button>

      {/* Summary Result */}
      {status === "done" && summary && (
        <Card className="mb-3">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground tracking-wider uppercase">
                总结结果
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={handleCopy}>
                <Copy className="h-3 w-3" />
                {copied ? "已复制" : "复制"}
              </Button>
            </div>
            <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-[300px] overflow-y-auto text-foreground">
              {summary}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error */}
      {status === "error" && (
        <Card className="mb-3 border-destructive/50 bg-destructive/5">
          <CardContent className="p-3 text-sm text-destructive whitespace-pre-wrap leading-relaxed">
            {errorMsg}
          </CardContent>
        </Card>
      )}

      {/* History Section */}
      <Separator className="my-3" />

      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <History className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">历史记录</span>
          </div>
          {historyLoaded && history.length > 0 && (
            <Button
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs font-medium"
              onClick={openHistoryPage}>
              查看全部
            </Button>
          )}
        </div>

        {!historyLoaded && (
          <p className="text-center text-sm text-muted-foreground py-4">加载中...</p>
        )}
        {historyLoaded && history.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-4">暂无历史记录</p>
        )}

        {historyLoaded && recent.length > 0 && (
          <div className="flex flex-col gap-2">
            {recent.map((r) => (
              <Card
                key={r.id}
                className="cursor-pointer hover:bg-accent/50 transition-colors"
                onClick={openHistoryPage}>
                <CardContent className="p-2.5">
                  <div className="text-sm font-medium truncate mb-0.5">
                    {r.pageTitle}
                  </div>
                  <div className="text-xs text-muted-foreground mb-1">
                    {formatTimestamp(r.timestamp)}
                  </div>
                  <div className="text-xs text-muted-foreground/80 leading-relaxed truncate">
                    {r.summary.slice(0, 100)}
                    {r.summary.length > 100 ? "..." : ""}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Footer Hint */}
      {status === "idle" && (
        <p className="text-xs text-muted-foreground/60 text-center mt-4 mb-0 leading-relaxed">
          点击按钮一键总结，摘要保存至
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs font-medium mx-1"
            onClick={openHistoryPage}>
            历史记录
          </Button>
        </p>
      )}

      <Toaster />
    </div>
  )
}

/** Compare two URLs ignoring protocol (http vs https) and trailing slash. */
function urlsMatch(a: string, b: string): boolean {
  try {
    const ua = new URL(a)
    const ub = new URL(b)
    return ua.host === ub.host && ua.pathname.replace(/\/$/, "") === ub.pathname.replace(/\/$/, "")
  } catch {
    return a === b
  }
}

export default IndexPopup
