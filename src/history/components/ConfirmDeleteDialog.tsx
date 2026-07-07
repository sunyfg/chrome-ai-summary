import { Button } from "~src/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~src/components/ui/dialog"

export function ConfirmDeleteDialog({
  deleteId,
  recordTitle,
  onOpenChange,
  onConfirm
}: {
  deleteId: string | null
  recordTitle?: string
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={deleteId !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>确认删除</DialogTitle>
          <DialogDescription>
            确定要删除这条记录吗？此操作不可撤销。
            {recordTitle && (
              <span className="block mt-2 text-foreground/80 font-medium">
                《{recordTitle}》
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            确认删除
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
