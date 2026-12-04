import { Info } from '@phosphor-icons/react'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react'
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'

/**
 * #17 动态滚动数字 (AnimatedNumber)
 * 使用 Motion useSpring + useTransform 实现无React重渲染的平滑数字跳动
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  className = '',
}: {
  value: number
  decimals?: number
  className?: string
}) {
  const spring = useSpring(value, { stiffness: 180, damping: 24, mass: 0.6 })
  const display = useTransform(spring, (latest) =>
    decimals > 0 ? latest.toFixed(decimals) : Math.round(latest).toString()
  )
  const [rendered, setRendered] = useState<string>(() =>
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString()
  )

  useEffect(() => {
    spring.set(value)
  }, [value, spring])

  useEffect(() => {
    return display.on('change', (v) => setRendered(v))
  }, [display])

  return <span className={`tabular ${className}`}>{rendered}</span>
}

/**
 * #1 磁吸按钮 (MagneticButton)
 * 桌面指针靠近产生微幅磁吸位移（通过 MotionValue 不触发重渲染），触摸设备优雅降级为物理按压反馈
 */
interface MagneticButtonProps {
  children: ReactNode
  onClick?: () => void
  className?: string
  variant?: 'primary' | 'ghost'
  ariaLabel?: string
  title?: string
  trailingIcon?: ReactNode
}

export function MagneticButton({
  children,
  onClick,
  className = '',
  variant = 'ghost',
  ariaLabel,
  title,
  trailingIcon,
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 260, damping: 18 })
  const y = useSpring(rawY, { stiffness: 260, damping: 18 })

  const handleMove = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    rawX.set(dx * 0.18)
    rawY.set(dy * 0.22)
  }

  const handleLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <motion.button
      ref={ref}
      type="button"
      style={{ x, y }}
      whileTap={{ scale: 0.96 }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
      className={`${variant === 'primary' ? 'btn-primary-pill' : 'btn-ghost-pill'} ${className}`}
    >
      <span>{children}</span>
      {trailingIcon && <span className="btn-trailing-orb">{trailingIcon}</span>}
    </motion.button>
  )
}

/**
 * #3 动态分段选择器 (AnimatedSegmentedControl)
 * 共享 layoutId 滑动指示胶囊，模拟 iOS 原生 Segmented Control
 */
export interface SegmentOption<T extends string | number> {
  value: T
  label: string
  title?: string
}

export function AnimatedSegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  layoutGroupId,
  compact = false,
  fullWidth = false,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (next: T) => void
  layoutGroupId: string
  compact?: boolean
  fullWidth?: boolean
}) {
  return (
    <div
      className={`segmented-control ${compact ? 'compact' : ''}`}
      style={fullWidth ? { width: '100%' } : undefined}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="tab"
            aria-selected={active}
            title={opt.title}
            className={`seg-btn ${active ? 'active' : ''}`}
            style={fullWidth ? { flex: 1 } : undefined}
            onClick={() => onChange(opt.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                className="seg-indicator"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="seg-label">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * #7 聚光灯卡片 + Double-Bezel 暗钛双层结构 (SpotlightCard)
 * 外壳 + 同心圆角内核 + 光标跟随径向光斑（通过 DOM CSS 变量实现零 React 重渲染）
 */
export function SpotlightCard({
  children,
  className = '',
  as = 'section',
  ariaLabel,
}: {
  children: ReactNode
  className?: string
  as?: 'section' | 'aside' | 'div'
  ariaLabel?: string
}) {
  const outerRef = useRef<HTMLDivElement>(null)

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    const el = outerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`)
    el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`)
  }

  const Tag = as
  return (
    <Tag
      ref={outerRef as React.RefObject<never>}
      aria-label={ariaLabel}
      onMouseMove={handleMove}
      className={`bezel-shell ${className}`}
    >
      <div className="bezel-spotlight" aria-hidden="true" />
      <div className="bezel-core">{children}</div>
    </Tag>
  )
}

/**
 * #8 三维倾斜舞台 (TiltStage)
 * 用于同心三环主视觉，桌面端跟随指针产生温和空间透视，移动端自动禁用防止误触
 */
export function TiltStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const rawRx = useMotionValue(0)
  const rawRy = useMotionValue(0)
  const rotateX = useSpring(rawRx, { stiffness: 180, damping: 22 })
  const rotateY = useSpring(rawRy, { stiffness: 180, damping: 22 })

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    rawRy.set(px * 10)
    rawRx.set(-py * 10)
  }

  const handleLeave = () => {
    rawRx.set(0)
    rawRy.set(0)
  }

  return (
    <div style={{ perspective: 900 }}>
      <motion.div
        ref={ref}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className="hero-ring-stage"
      >
        {children}
      </motion.div>
    </div>
  )
}

/**
 * #12 智能定位浮层 (SmartPopover)
 * 自动检测触发器视口左右边界以防屏幕边缘裁切，支持点击外部与 ESC 关闭
 */
export function SmartPopover({
  label,
  content,
}: {
  label: string
  content: string
}) {
  const [open, setOpen] = useState(false)
  const [alignRight, setAlignRight] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const handleToggle = () => {
    if (!open && wrapRef.current) {
      const rect = wrapRef.current.getBoundingClientRect()
      setAlignRight(rect.left > window.innerWidth - 260)
    }
    setOpen((v) => !v)
  }

  return (
    <div ref={wrapRef} className="smart-popover-wrap">
      <button
        type="button"
        className="popover-trigger"
        onClick={handleToggle}
        aria-label={`查看 ${label} 说明`}
        aria-expanded={open}
      >
        <Info size={13} weight="regular" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="tooltip"
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
            className={`smart-popover-box ${alignRight ? 'align-right' : 'align-left'}`}
          >
            <strong className="smart-popover-title">{label}</strong>
            <p className="smart-popover-text">{content}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
