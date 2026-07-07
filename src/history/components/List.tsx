import { Trash2 } from "lucide-react"

import { Button } from "~src/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "~src/components/ui/card"
import type { HistoryRecord } from "~src/types"
import { formatTimestamp } from "~src/utils/format"

export function List({
  records,
  loaded,
  onOpenDetail,
  onDelete
}: {
  records: HistoryRecord[]
  loaded: boolean
  onOpenDetail: (record: HistoryRecord) => void
  onDelete: (id: string) => void
}) {
  if (!loaded) {
    return (
      <p className="text-center text-sm text-muted-foreground py-12">
        加载中...
      </p>
    )
  }

  if (records.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-base text-muted-foreground mb-1">暂无历史记录</p>
        <p className="text-sm text-muted-foreground/60">
          在扩展弹出窗口中总结页面后，记录将显示在这里
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {records.map((r) => (
        <Card
          key={r.id}
          className="cursor-pointer hover:bg-accent/50 transition-colors">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <div
                className="flex-1 min-w-0"
                onClick={() => onOpenDetail(r)}>
                <div className="text-sm font-medium truncate mb-1">
                  {r.pageTitle}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2 flex-wrap">
                  <span>{formatTimestamp(r.timestamp)}</span>
                  {r.pageUrl && (
                    <>
                      <span className="text-border">·</span>
                      <span className="truncate max-w-[260px]">{r.pageUrl}</span>
                    </>
                  )}
                </div>
                <div className="text-xs text-muted-foreground/80 leading-relaxed line-clamp-2">
                  {r.summary.slice(0, 160)}
                  {r.summary.length > 160 ? "..." : ""}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 self-start text-muted-foreground hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(r.id)
                }}
                title="删除">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
