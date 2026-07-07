import { useCallback, useEffect, useState } from "react"

import { Button } from "~src/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "~src/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~src/components/ui/dialog"
import { Toaster } from "~src/components/ui/toaster"
import { ConfirmDeleteDialog } from "~src/history/components/ConfirmDeleteDialog"
import { Detail } from "~src/history/Detail"
import { List } from "~src/history/List"
import { toast } from "~src/hooks/use-toast"
import { clearHistory, deleteHistory, loadHistory } from "~src/storage/history"
import type { HistoryRecord } from "~src/types"

function HistoryPage() {
  const [records, setRecords] = useState<HistoryRecord[]>([])
  const [loaded, setLoaded] = useState(false)
  const [selected, setSelected] = useState<HistoryRecord | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const load = useCallback(async () => {
    setRecords(await loadHistory())
    setLoaded(true)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const backToList = () => setSelected(null)

  const handleDelete = async (id: string) => {
    await deleteHistory(id)
    setRecords((prev) => prev.filter((r) => r.id !== id))
    if (selected?.id === id) {
      backToList()
    }
    setConfirmDeleteId(null)
    toast({ content: "已删除" })
  }

  const handleClearAll = async () => {
    await clearHistory()
    setRecords([])
    setConfirmClear(false)
    backToList()
    toast({ content: "已清空" })
  }

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text)
    toast({ content: "已复制" })
  }

  return (
    <div className="min-h-screen bg-muted/30 flex justify-center p-6 sm:p-10">
      {selected ? (
        <Detail
          record={selected}
          onBack={backToList}
          onDelete={setConfirmDeleteId}
          onCopy={handleCopy}
        />
      ) : (
        <Card className="w-full max-w-2xl self-start">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="text-xl">历史记录</CardTitle>
              {records.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setConfirmClear(true)}>
                  清空全部
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <List
              records={records}
              loaded={loaded}
              onOpenDetail={setSelected}
              onDelete={setConfirmDeleteId}
            />
          </CardContent>
        </Card>
      )}

      {/* Shared dialogs (rendered outside conditional branches so they work from both views) */}
      <ConfirmDeleteDialog
        deleteId={confirmDeleteId}
        recordTitle={
          confirmDeleteId
            ? records.find((r) => r.id === confirmDeleteId)?.pageTitle
            : undefined
        }
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null)
        }}
        onConfirm={async () => {
          if (confirmDeleteId) {
            await handleDelete(confirmDeleteId)
          }
        }}
      />

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认清空</DialogTitle>
            <DialogDescription>
              确定要清空全部历史记录吗？此操作不可撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmClear(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleClearAll}>
              确认清空
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Toaster />
    </div>
  )
}

export default HistoryPage
