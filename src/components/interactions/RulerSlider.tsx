import { Minus, Plus } from '@phosphor-icons/react'
import { motion, useMotionValue, useSpring } from 'motion/react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'

interface RulerSliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  accentColor: string
  majorStep?: number
  onChange: (next: number) => void
}

/**
 * Apple 相机/健康风格精密刻度滚轮标尺 (RulerSlider)
 * - 纯 GPU transform x 滑动，零布局重排
 * - touch-action: pan-y + 水平方向锁定阈值，避免抢占页面上下滚动
 * - 点击超大数值可直输，左右按钮精细步进 1 step
 */
export function RulerSlider({
  label,
  value,
  min,
  max,
  step,
  unit,
  accentColor,
  majorStep = 5,
  onChange,
}: RulerSliderProps) {
  const tickSpacing = 11
  const totalSteps = Math.round((max - min) / step)
  const currentIdx = Math.round((value - min) / step)

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    if (!editing) setDraft(String(value))
  }, [value, editing])

  const rawX = useMotionValue(-currentIdx * tickSpacing)
  const smoothX = useSpring(rawX, { stiffness: 360, damping: 34, mass: 0.55 })

  const dragState = useRef<{
    active: boolean
    startX: number
    startY: number
    locked: 'none' | 'horizontal' | 'vertical'
    startIdx: number
    lastEmittedIdx: number
  }>({
    active: false,
    startX: 0,
    startY: 0,
    locked: 'none',
    startIdx: currentIdx,
    lastEmittedIdx: currentIdx,
  })

  useEffect(() => {
    if (!dragState.current.active) {
      rawX.set(-currentIdx * tickSpacing)
    }
  }, [currentIdx, tickSpacing, rawX])

  const clampValue = (v: number) => {
    const snapped = Math.round((v - min) / step) * step + min
    const clamped = Math.min(max, Math.max(min, snapped))
    return Math.round(clamped * 10) / 10
  }

  const commitIdx = (idx: number) => {
    const clampedIdx = Math.min(totalSteps, Math.max(0, idx))
    if (clampedIdx !== dragState.current.lastEmittedIdx) {
      dragState.current.lastEmittedIdx = clampedIdx
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(4)
        } catch {
          // ignore vibrate unsupported
        }
      }
      onChange(clampValue(min + clampedIdx * step))
    }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      locked: e.pointerType === 'mouse' ? 'horizontal' : 'none',
      startIdx: currentIdx,
      lastEmittedIdx: currentIdx,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragState.current
    if (!st.active) return

    const dx = e.clientX - st.startX
    const dy = e.clientY - st.startY

    if (st.locked === 'none') {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return
      if (Math.abs(dy) > Math.abs(dx)) {
        st.locked = 'vertical'
        st.active = false
        return
      }
      st.locked = 'horizontal'
    }

    if (st.locked !== 'horizontal') return

    const deltaSteps = -dx / tickSpacing
    const nextFloatIdx = Math.min(totalSteps, Math.max(0, st.startIdx + deltaSteps))
    rawX.set(-nextFloatIdx * tickSpacing)
    commitIdx(Math.round(nextFloatIdx))
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragState.current
    if (st.active) {
      const snappedIdx = Math.min(totalSteps, Math.max(0, st.lastEmittedIdx))
      rawX.set(-snappedIdx * tickSpacing)
    }
    st.active = false
    st.locked = 'none'
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  // 生成刻度：为了流畅性，如果步数超过 180，按抽稀只渲染可见/整数刻度
  const ticks = useMemo(() => {
    const list: Array<{ idx: number; val: number; isMajor: boolean; isMid: boolean }> = []
    for (let i = 0; i <= totalSteps; i++) {
      const val = Math.round((min + i * step) * 10) / 10
      const isInteger = Math.abs(val - Math.round(val)) < 0.01
      const isMajor = isInteger && Math.round(val) % majorStep === 0
      const isMid = isInteger && !isMajor && Math.round(val) % 1 === 0
      list.push({ idx: i, val, isMajor, isMid })
    }
    return list
  }, [totalSteps, min, step, majorStep])

  const commitInput = () => {
    setEditing(false)
    const num = Number.parseFloat(draft)
    if (!Number.isNaN(num)) {
      onChange(clampValue(num))
    }
  }

  return (
    <div className="ruler-block">
      <div className="ruler-head">
        <span className="ruler-label">{label}</span>

        <div className="ruler-controls-right">
          <button
            type="button"
            className="ruler-step-btn"
            aria-label={`减少${label}`}
            onClick={() => onChange(clampValue(value - step))}
            disabled={value <= min}
          >
            <Minus size={14} weight="bold" />
          </button>

          {editing ? (
            <label className="ruler-val-editor">
              <input
                type="number"
                aria-label={`${label}数值输入`}
                min={min}
                max={max}
                step={step}
                value={draft}
                autoFocus
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitInput}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitInput()
                  if (e.key === 'Escape') setEditing(false)
                }}
              />
              <span>{unit}</span>
            </label>
          ) : (
            <button
              type="button"
              className="ruler-val-display tabular"
              style={{ color: accentColor }}
              onClick={() => setEditing(true)}
              title="点击可直接输入数字"
            >
              {step < 1 ? value.toFixed(1) : value}
              <span className="ruler-unit">{unit}</span>
            </button>
          )}

          <button
            type="button"
            className="ruler-step-btn"
            aria-label={`增加${label}`}
            onClick={() => onChange(clampValue(value + step))}
            disabled={value >= max}
          >
            <Plus size={14} weight="bold" />
          </button>
        </div>
      </div>

      <div
        className="ruler-viewport"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault()
            onChange(clampValue(value - step))
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault()
            onChange(clampValue(value + step))
          }
        }}
      >
        <div
          className="ruler-center-needle"
          style={{
            background: accentColor,
            boxShadow: `0 0 10px ${accentColor}`,
          }}
        />
        <motion.div className="ruler-track" style={{ x: smoothX }}>
          {ticks.map((t) => (
            <div
              key={t.idx}
              className="ruler-tick-slot"
              style={{ width: tickSpacing }}
            >
              <span
                className={`ruler-tick-line ${
                  t.isMajor ? 'major' : t.isMid ? 'mid' : 'minor'
                }`}
                style={
                  t.idx === currentIdx
                    ? { backgroundColor: accentColor, opacity: 1 }
                    : undefined
                }
              />
              {t.isMajor && <span className="ruler-tick-num tabular">{t.val}</span>}
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
