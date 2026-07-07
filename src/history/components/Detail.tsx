import { marked } from "marked"
import { ArrowLeft, Copy, ExternalLink, Trash2 } from "lucide-react"

import { Button } from "~src/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "~src/components/ui/card"
import { Separator } from "~src/components/ui/separator"
import type { HistoryRecord } from "~src/types"
import { formatTimestamp } from "~src/utils/format"

export function Detail({
  record,
  onBack,
  onDelete,
  onCopy
}: {
  record: HistoryRecord
  onBack: () => void
  onDelete: (id: string) => void
  onCopy: (text: string) => Promise<void>
}) {
  return (
    <Card className="w-full max-w-2xl self-start">
      <CardHeader>
        <Button
          variant="ghost"
          size="sm"
          className="w-fit gap-1 -ml-2 mb-2 text-muted-foreground"
          onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          返回列表
        </Button>
        <CardTitle className="text-xl leading-snug">
          {record.pageTitle}
        </CardTitle>
        <CardDescription>
          <div className="flex flex-col gap-1.5 mt-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">
                {formatTimestamp(record.timestamp)}
              </span>
            </div>
            {record.pageUrl && (
              <div className="flex items-center gap-1.5">
                <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />
                <a
                  href={record.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline break-all">
                  {record.pageUrl}
                </a>
              </div>
            )}
          </div>
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="pt-6">
        <div
          className="text-sm leading-relaxed text-foreground prose prose-sm max-w-none prose-headings:font-semibold prose-a:text-primary prose-code:bg-muted prose-code:px-1 prose-code:rounded prose-pre:bg-muted prose-pre:border"
          dangerouslySetInnerHTML={{ __html: marked.parse(record.summary) }}
        />
        <div className="flex gap-3 mt-6">
          <Button
            variant="default"
            size="sm"
            className="gap-1.5"
            onClick={() => onCopy(record.summary)}>
            <Copy className="h-4 w-4" />
            复制摘要
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-destructive border-destructive/50 hover:bg-destructive/10"
            onClick={() => onDelete(record.id)}>
            <Trash2 className="h-4 w-4" />
            删除此记录
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
