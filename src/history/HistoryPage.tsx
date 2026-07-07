import { useCallback, useEffect, useState } from "react"

import Toast from "~src/components/Toast"
import { clearHistory, deleteHistory, loadHistory } from "~src/storage/history"
import type { HistoryRecord } from "~src/types"
import { COLORS } from "~src/utils/constants"
import { formatTimestamp } from "~src/utils/format"

type ViewMode = "list" | "detail"

function HistoryPage() {
  const [records, setRecords] = useState<HistoryRecord[]>([])
  const [loaded, setLoaded] = useState(false)
  const [view, setView] = useState<ViewMode>("list")
  const [selected, setSelected] = useState<HistoryRecord | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [toast, setToast] = useState("")

  const load = useCallback(async () => {
    setRecords(await loadHistory())
    setLoaded(true)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openDetail = (record: HistoryRecord) => {
    setSelected(record)
    setView("detail")
  }

  const backToList = () => {
    setView("list")
    setSelected(null)
  }

  const handleDelete = async (id: string) => {
    await deleteHistory(id)
    setRecords((prev) => prev.filter((r) => r.id !== id))
    if (selected?.id === id) {
      backToList()
    }
  }

  const handleClearAll = async () => {
    await clearHistory()
    setRecords([])
    setConfirmClear(false)
    backToList()
  }

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text)
    setToast("✅ 已复制到剪贴板")
    setTimeout(() => setToast(""), 2000)
  }

  /* ===== Detail View ===== */

  if (view === "detail" && selected) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <button onClick={backToList} style={backBtnStyle}>
            ← 返回列表
          </button>

          <h1 style={detailTitleStyle}>{selected.pageTitle}</h1>

          <div style={metaRowStyle}>
            <span style={metaIconStyle}>🕐</span>
            <span style={metaTextStyle}>{formatTimestamp(selected.timestamp)}</span>
          </div>
          {selected.pageUrl && (
            <div style={metaRowStyle}>
              <span style={metaIconStyle}>🔗</span>
              <a
                href={selected.pageUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={linkStyle}>
                {selected.pageUrl}
              </a>
            </div>
          )}

          <div style={dividerStyle} />

          <div style={summaryBlockStyle}>{selected.summary}</div>

          <div style={detailActionsStyle}>
            <button
              onClick={() => handleCopy(selected.summary)}
              style={secondaryBtnStyle}>
              📋 复制摘要
            </button>
            <button
              onClick={() => handleDelete(selected.id)}
              style={dangerBtnStyle}>
              🗑️ 删除此记录
            </button>
          </div>

          {toast && <Toast message={toast} />}
        </div>
      </div>
    )
  }

  /* ===== List View ===== */

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <div style={listHeaderStyle}>
          <h1 style={listTitleStyle}>📋 历史记录</h1>
          {records.length > 0 && !confirmClear && (
            <button onClick={() => setConfirmClear(true)} style={clearAllBtnStyle}>
              清空全部
            </button>
          )}
          {confirmClear && (
            <div style={confirmRowStyle}>
              <span style={{ fontSize: 13, color: COLORS.textSecondary }}>
                确认清空全部历史记录？
              </span>
              <button onClick={handleClearAll} style={confirmBtnStyle}>
                确认
              </button>
              <button onClick={() => setConfirmClear(false)} style={cancelBtnStyle}>
                取消
              </button>
            </div>
          )}
        </div>

        {!loaded && <p style={emptyStyle}>加载中...</p>}

        {loaded && records.length === 0 && (
          <div style={emptyBlockStyle}>
            <p style={{ ...emptyStyle, fontSize: 15, margin: 0 }}>
              暂无历史记录
            </p>
            <p style={{ color: COLORS.textTertiary, fontSize: 13, margin: "6px 0 0" }}>
              在扩展弹出窗口中总结页面后，记录将显示在这里
            </p>
          </div>
        )}

        {loaded && records.length > 0 && (
          <div style={listStyle}>
            {records.map((r) => (
              <div
                key={r.id}
                onClick={() => openDetail(r)}
                style={itemStyle}>
                <div style={itemContentStyle}>
                  <div style={itemTitleStyle}>{r.pageTitle}</div>
                  <div style={itemMetaStyle}>
                    <span>{formatTimestamp(r.timestamp)}</span>
                    {r.pageUrl && (
                      <>
                        <span style={dotStyle}>·</span>
                        <span style={urlTruncateStyle}>{r.pageUrl}</span>
                      </>
                    )}
                  </div>
                  <div style={itemSummaryStyle}>
                    {r.summary.slice(0, 160)}
                    {r.summary.length > 160 ? "..." : ""}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(r.id)
                  }}
                  style={deleteBtnStyle}
                  title="删除">
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ===== Styles ===== */

const pageStyle: React.CSSProperties = {
  minHeight: "100vh",
  background: "#f3f4f6",
  padding: "32px 16px 48px",
  fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  display: "flex",
  justifyContent: "center"
}

const cardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 640,
  background: COLORS.white,
  borderRadius: 12,
  boxShadow: "0 1px 3px rgba(0,0,0,.08)",
  padding: "28px 24px",
  alignSelf: "flex-start"
}

const listHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 20,
  flexWrap: "wrap",
  gap: 8
}

const listTitleStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 700,
  margin: 0,
  color: COLORS.textPrimary
}

const clearAllBtnStyle: React.CSSProperties = {
  background: "none",
  border: `1px solid ${COLORS.border}`,
  borderRadius: 6,
  padding: "5px 12px",
  fontSize: 13,
  cursor: "pointer",
  color: COLORS.textSecondary
}

const confirmRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8
}

const confirmBtnStyle: React.CSSProperties = {
  background: COLORS.danger,
  color: COLORS.white,
  border: "none",
  borderRadius: 5,
  padding: "5px 12px",
  fontSize: 13,
  cursor: "pointer"
}

const cancelBtnStyle: React.CSSProperties = {
  background: "none",
  border: `1px solid ${COLORS.border}`,
  borderRadius: 5,
  padding: "5px 10px",
  fontSize: 13,
  cursor: "pointer",
  color: COLORS.textSecondary
}

const emptyStyle: React.CSSProperties = {
  textAlign: "center",
  color: COLORS.textTertiary,
  fontSize: 14,
  padding: "24px 0"
}

const emptyBlockStyle: React.CSSProperties = {
  textAlign: "center",
  padding: "48px 0"
}

const listStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 10
}

const itemStyle: React.CSSProperties = {
  display: "flex",
  gap: 10,
  background: COLORS.surface,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 10,
  padding: "14px 14px",
  cursor: "pointer",
  transition: "box-shadow .15s, border-color .15s"
}

const itemContentStyle: React.CSSProperties = {
  flex: 1,
  minWidth: 0
}

const itemTitleStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: COLORS.textPrimary,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  marginBottom: 4
}

const itemMetaStyle: React.CSSProperties = {
  fontSize: 12,
  color: COLORS.textTertiary,
  marginBottom: 6,
  display: "flex",
  alignItems: "center",
  gap: 4,
  flexWrap: "wrap"
}

const dotStyle: React.CSSProperties = {
  color: COLORS.border,
  margin: "0 2px"
}

const urlTruncateStyle: React.CSSProperties = {
  maxWidth: 280,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis"
}

const itemSummaryStyle: React.CSSProperties = {
  fontSize: 13,
  color: COLORS.textSecondary,
  lineHeight: 1.6
}

const deleteBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  fontSize: 15,
  cursor: "pointer",
  padding: "4px 4px",
  borderRadius: 5,
  alignSelf: "flex-start",
  lineHeight: 1,
  opacity: 0.4,
  transition: "opacity .15s",
  flexShrink: 0
}

const backBtnStyle: React.CSSProperties = {
  background: "none",
  border: `1px solid ${COLORS.border}`,
  borderRadius: 6,
  padding: "6px 14px",
  fontSize: 13,
  cursor: "pointer",
  color: COLORS.textSecondary,
  marginBottom: 18
}

const detailTitleStyle: React.CSSProperties = {
  fontSize: 20,
  fontWeight: 700,
  margin: "0 0 14px",
  color: COLORS.textPrimary,
  lineHeight: 1.4
}

const metaRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  marginBottom: 6
}

const metaIconStyle: React.CSSProperties = {
  fontSize: 14,
  flexShrink: 0
}

const metaTextStyle: React.CSSProperties = {
  fontSize: 13,
  color: COLORS.textSecondary
}

const linkStyle: React.CSSProperties = {
  fontSize: 13,
  color: COLORS.primary,
  textDecoration: "none",
  wordBreak: "break-all",
  lineHeight: 1.4
}

const dividerStyle: React.CSSProperties = {
  height: 1,
  background: COLORS.border,
  margin: "14px 0"
}

const summaryBlockStyle: React.CSSProperties = {
  fontSize: 14,
  lineHeight: 1.8,
  color: COLORS.textPrimary,
  whiteSpace: "pre-wrap",
  padding: "4px 0",
  marginBottom: 8
}

const detailActionsStyle: React.CSSProperties = {
  display: "flex",
  gap: 10,
  marginTop: 16,
  flexWrap: "wrap"
}

const secondaryBtnStyle: React.CSSProperties = {
  background: COLORS.primary,
  color: COLORS.white,
  border: "none",
  borderRadius: 7,
  padding: "9px 18px",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer"
}

const dangerBtnStyle: React.CSSProperties = {
  background: COLORS.white,
  color: COLORS.danger,
  border: `1px solid ${COLORS.danger}`,
  borderRadius: 7,
  padding: "9px 18px",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer"
}

export default HistoryPage
