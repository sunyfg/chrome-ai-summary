import {
  Toast,
  ToastProvider,
  ToastTitle,
  ToastViewport
} from "~src/components/ui/toast"
import { useToast } from "~src/components/ui/use-toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, content, ...props }) {
        return (
          <Toast key={id} {...props}>
            <ToastTitle>{content}</ToastTitle>
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
