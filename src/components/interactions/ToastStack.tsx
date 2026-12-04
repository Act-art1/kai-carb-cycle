import { CheckCircle, Info, Warning, X } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'

export interface ToastNotice {
  id: string
  title: string
  detail?: string
  tone?: 'success' | 'info' | 'warn'
}

/**
 * #20 堆叠通知 (ToastStack)
 * 仿 Sonner / iOS 通知堆叠，多条触发时旧通知按纵深缩进，悬停或点击可展开
 */
export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastNotice[]
  onDismiss: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(false)

  if (toasts.length === 0) return null

  const visible = toasts.slice(-3)

  return (
    <div
      className="toast-stack-root"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {visible.map((toast, idx) => {
          const depthFromFront = visible.length - 1 - idx
          const scale = expanded ? 1 : 1 - depthFromFront * 0.055
          const offsetY = expanded
            ? -depthFromFront * 66
            : -depthFromFront * 10
          const opacity = expanded ? 1 : Math.max(0.55, 1 - depthFromFront * 0.22)

          return (
            <motion.div
              key={toast.id}
              className="toast-stack-card"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity, y: offsetY, scale }}
              exit={{ opacity: 0, y: 16, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              style={{ zIndex: 90 - depthFromFront }}
            >
              <span className="toast-icon">
                {toast.tone === 'warn' ? (
                  <Warning size={17} color="#FF9F0A" weight="fill" />
                ) : toast.tone === 'info' ? (
                  <Info size={17} color="#00D9F5" weight="fill" />
                ) : (
                  <CheckCircle size={17} color="#92E82A" weight="fill" />
                )}
              </span>
              <div className="toast-body">
                <div className="toast-title">{toast.title}</div>
                {toast.detail && <div className="toast-detail">{toast.detail}</div>}
              </div>
              <button
                type="button"
                className="toast-close"
                onClick={() => onDismiss(toast.id)}
                aria-label="关闭通知"
              >
                <X size={13} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
