import { ArrowsLeftRight } from '@phosphor-icons/react'
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { DayPlan, DietMethod } from '../../engine/types'

interface CarbComparisonSliderProps {
  highDay: DayPlan
  lowDay: DayPlan
  method: DietMethod
}

/**
 * #13 对比滑块 (CarbComparisonSlider)
 * 实时对比当前用户高碳日与低碳日的宏量结构与热量差，支持鼠标与 iPhone 触摸滑动
 */
export function CarbComparisonSlider({
  highDay,
  lowDay,
  method,
}: CarbComparisonSliderProps) {
  const [splitPct, setSplitPct] = useState(50)
  const trackRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return
    const next = ((clientX - rect.left) / rect.width) * 100
    setSplitPct(Math.max(12, Math.min(88, next)))
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    updateFromClientX(e.clientX)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    updateFromClientX(e.clientX)
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  const highTitle = method === 'tanchengyi' ? '极高碳重启日' : '高碳日'
  const lowTitle = method === 'tanchengyi' ? '极低碳燃脂日' : '低碳日'
  const calSpread = Math.abs(highDay.calories - lowDay.calories)

  return (
    <div className="compare-slider-wrap">
      <div className="compare-head">
        <span className="compare-title">高碳日与低碳日代谢对比滑块</span>
        <span className="compare-delta tabular">
          高低碳热差 {calSpread} kcal（拖动中央手柄对比）
        </span>
      </div>

      <div
        ref={trackRef}
        className="compare-stage"
        role="slider"
        aria-label="高碳日与低碳日对比滑块"
        aria-valuemin={12}
        aria-valuemax={88}
        aria-valuenow={Math.round(splitPct)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setSplitPct((p) => Math.max(12, p - 5))
          if (e.key === 'ArrowRight') setSplitPct((p) => Math.min(88, p + 5))
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {/* 底层裁剪：低碳日右侧面 */}
        <div
          className="compare-layer compare-low"
          style={{ clipPath: `inset(0 0 0 ${splitPct}%)` }}
        >
          <div className="compare-layer-inner align-end">
            <span className="compare-pill low">{lowTitle}</span>
            <strong className="compare-kcal tabular">{lowDay.calories} kcal</strong>
            <div className="compare-macros tabular">
              <span>碳水 {lowDay.carbsG}g</span>
              <span>蛋白 {lowDay.proteinG}g</span>
              <span>脂肪 {lowDay.fatG}g</span>
            </div>
            <span className="compare-note">{lowDay.workout.cardioDuration}</span>
          </div>
        </div>

        {/* 顶层裁剪：高碳日左侧面 */}
        <div
          className="compare-layer compare-high"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <div className="compare-layer-inner align-start">
            <span className="compare-pill high">{highTitle}</span>
            <strong className="compare-kcal tabular">{highDay.calories} kcal</strong>
            <div className="compare-macros tabular">
              <span>碳水 {highDay.carbsG}g</span>
              <span>蛋白 {highDay.proteinG}g</span>
              <span>脂肪 {highDay.fatG}g</span>
            </div>
            <span className="compare-note">{highDay.workout.focusMuscle}</span>
          </div>
        </div>

        {/* 分割线与可拖拽手柄 */}
        <div className="compare-divider" style={{ left: `${splitPct}%` }}>
          <div className="compare-handle" aria-hidden="true">
            <ArrowsLeftRight size={14} weight="bold" />
          </div>
        </div>
      </div>
    </div>
  )
}
