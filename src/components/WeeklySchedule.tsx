import {
  ArrowCounterClockwise,
  CheckSquare,
  DotsThree,
  DotsSixVertical,
  Square,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { CarbDayType, DayPlan, DietMethod, WeeklySummary } from '../engine/types'
import { ActivityRings } from './ActivityRings'
import { CarbComparisonSlider } from './interactions/CarbComparisonSlider'
import { AnimatedNumber, SpotlightCard } from './interactions/MotionPrimitives'

interface WeeklyScheduleProps {
  days: DayPlan[]
  tdee: number
  selectedDayIndex: number
  method: DietMethod
  summary: WeeklySummary
  batchMode: boolean
  onToggleBatchMode: () => void
  onSelectDay: (dayIndex: number) => void
  onCycleDayType: (dayIndex: number) => void
  onSetDayType: (dayIndex: number, type: CarbDayType) => void
  onSwapDays: (fromIndex: number, toIndex: number) => void
  onBatchSetDays: (indices: number[], type: CarbDayType) => void
  onResetPattern: () => void
}

const SHORT_TYPE_LABEL: Record<CarbDayType, string> = {
  high: '高碳',
  medium: '中碳',
  low: '低碳',
}

const EXTREME_TYPE_LABEL: Record<CarbDayType, string> = {
  high: '极高碳',
  medium: '极低碳',
  low: '极低碳',
}

export function WeeklySchedule({
  days,
  tdee,
  selectedDayIndex,
  method,
  summary,
  batchMode,
  onToggleBatchMode,
  onSelectDay,
  onCycleDayType,
  onSetDayType,
  onSwapDays,
  onBatchSetDays,
  onResetPattern,
}: WeeklyScheduleProps) {
  const [selectedBatchDays, setSelectedBatchDays] = useState<number[]>([])
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const [contextMenu, setContextMenu] = useState<{
    dayIndex: number
    x: number
    y: number
  } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!batchMode) setSelectedBatchDays([])
  }, [batchMode])

  useEffect(() => {
    if (!contextMenu) return
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onEsc)
    }
  }, [contextMenu])

  const toggleBatchDay = (idx: number) => {
    setSelectedBatchDays((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    )
  }

  const maxCarbs = Math.max(...days.map((d) => d.carbsG), 1)
  const maxCalories = Math.max(...days.map((d) => d.calories), tdee, 1) * 1.12
  const tdeeLineBottomPct = Math.min(95, Math.max(5, (tdee / maxCalories) * 100))

  const highDaySample = days.find((d) => d.carbType === 'high') ?? days[0]
  const lowDaySample = days.find((d) => d.carbType === 'low') ?? days[days.length - 1]

  const openContextMenuAt = (dayIndex: number, clientX: number, clientY: number) => {
    const safeX = Math.min(window.innerWidth - 190, Math.max(12, clientX))
    const safeY = Math.min(window.innerHeight - 190, Math.max(12, clientY))
    setContextMenu({ dayIndex, x: safeX, y: safeY })
  }

  return (
    <SpotlightCard as="section" ariaLabel="7天碳循环排期与趋势">
      <div className="ios-section-head">
        <div>
          <h2 className="ios-section-title">本周碳循环</h2>
          <div className="weekly-count-pills tabular">
            {method === 'kaishengwang' ? (
              <>
                <span style={{ color: '#92E82A' }}>{summary.highDays} 高碳</span>
                <span style={{ color: '#00D9F5' }}>{summary.mediumDays} 中碳</span>
                <span style={{ color: '#FF9F0A' }}>{summary.lowDays} 低碳</span>
              </>
            ) : (
              <>
                <span style={{ color: '#92E82A' }}>{summary.highDays} 极高碳</span>
                <span style={{ color: '#FF9F0A' }}>
                  {summary.lowDays + summary.mediumDays} 极低碳
                </span>
              </>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn-ghost-pill ${batchMode ? 'is-active' : ''}`}
            onClick={onToggleBatchMode}
          >
            {batchMode ? <CheckSquare size={14} color="#00D9F5" /> : <Square size={14} />}
            {batchMode ? '完成' : '批量'}
          </button>
          <button
            type="button"
            className="btn-ghost-pill"
            onClick={onResetPattern}
            aria-label="恢复推荐排布"
          >
            <ArrowCounterClockwise size={14} />
            重置
          </button>
        </div>
      </div>

      {/* 7 天迷你三环日历卡片 */}
      <div className="week-strip">
        {days.map((day) => {
          const isSelected = day.dayIndex === selectedDayIndex
          const isBatchChecked = selectedBatchDays.includes(day.dayIndex)
          const typeLabel =
            method === 'tanchengyi'
              ? EXTREME_TYPE_LABEL[day.carbType]
              : SHORT_TYPE_LABEL[day.carbType]

          const pillColor =
            day.carbType === 'high'
              ? { bg: 'rgba(146, 232, 42, 0.16)', color: '#92E82A' }
              : day.carbType === 'medium'
              ? { bg: 'rgba(0, 217, 245, 0.16)', color: '#00D9F5' }
              : { bg: 'rgba(255, 159, 10, 0.16)', color: '#FF9F0A' }

          return (
            <div
              key={day.dayIndex}
              role="button"
              tabIndex={0}
              draggable={!batchMode}
              onDragStart={() => setDragFrom(day.dayIndex)}
              onDragOver={(e) => {
                e.preventDefault()
                if (dragOver !== day.dayIndex) setDragOver(day.dayIndex)
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => {
                e.preventDefault()
                if (dragFrom !== null && dragFrom !== day.dayIndex) {
                  onSwapDays(dragFrom, day.dayIndex)
                }
                setDragFrom(null)
                setDragOver(null)
              }}
              onDragEnd={() => {
                setDragFrom(null)
                setDragOver(null)
              }}
              onContextMenu={(e) => {
                e.preventDefault()
                openContextMenuAt(day.dayIndex, e.clientX, e.clientY)
              }}
              className={`day-pill ${isSelected ? 'selected' : ''} ${
                dragOver === day.dayIndex ? 'drag-over' : ''
              } ${isBatchChecked ? 'batch-checked' : ''}`}
              onClick={() => {
                if (batchMode) {
                  toggleBatchDay(day.dayIndex)
                } else {
                  onSelectDay(day.dayIndex)
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  if (batchMode) toggleBatchDay(day.dayIndex)
                  else onSelectDay(day.dayIndex)
                }
              }}
            >
              <div className="day-pill-top">
                <span className="day-pill-drag" title="拖拽互换日期">
                  {batchMode ? (
                    isBatchChecked ? (
                      <CheckSquare size={14} color="#92E82A" weight="fill" />
                    ) : (
                      <Square size={14} color="#636366" />
                    )
                  ) : (
                    <DotsSixVertical size={12} color="#636366" />
                  )}
                </span>
                <span className="day-pill-name">{day.dayLabel}</span>
                <button
                  type="button"
                  className="day-more-btn"
                  aria-label={`${day.dayLabel}更多操作`}
                  onClick={(e) => {
                    e.stopPropagation()
                    openContextMenuAt(day.dayIndex, e.clientX, e.clientY)
                  }}
                >
                  <DotsThree size={14} weight="bold" />
                </button>
              </div>

              <ActivityRings
                size={46}
                strokeWidth={4.5}
                gap={2}
                rings={[
                  {
                    id: `m-${day.dayIndex}`,
                    progress: day.calories / Math.max(1, tdee),
                    colorStart: '#FA114F',
                    colorEnd: '#FF4575',
                    trackColor: 'rgba(250, 17, 79, 0.18)',
                  },
                  {
                    id: `c-${day.dayIndex}`,
                    progress: day.carbsG / maxCarbs,
                    colorStart: '#92E82A',
                    colorEnd: '#C4FF4D',
                    trackColor: 'rgba(146, 232, 42, 0.18)',
                  },
                  {
                    id: `p-${day.dayIndex}`,
                    progress: 0.85,
                    colorStart: '#00D9F5',
                    colorEnd: '#52EEFF',
                    trackColor: 'rgba(0, 217, 245, 0.18)',
                  },
                ]}
              />

              <span className="day-pill-kcal tabular">{day.calories}</span>
              <span className="tabular" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                碳 {day.carbsG}g
              </span>

              <button
                type="button"
                className="day-type-toggle"
                style={{ background: pillColor.bg, color: pillColor.color }}
                title="点击切换该日碳循环类型"
                onClick={(e) => {
                  e.stopPropagation()
                  onCycleDayType(day.dayIndex)
                }}
              >
                {typeLabel}
              </button>
            </div>
          )
        })}
      </div>

      {/* 批量操作条 */}
      <AnimatePresence>
        {batchMode && (
          <motion.div
            className="batch-action-bar"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          >
            <span className="tabular" style={{ fontSize: 13, fontWeight: 600 }}>
              已选 {selectedBatchDays.length} 天
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="batch-btn high"
                disabled={selectedBatchDays.length === 0}
                onClick={() => {
                  onBatchSetDays(selectedBatchDays, 'high')
                  setSelectedBatchDays([])
                }}
              >
                {method === 'tanchengyi' ? '设为极高碳' : '设为高碳日'}
              </button>
              {method === 'kaishengwang' && (
                <button
                  type="button"
                  className="batch-btn medium"
                  disabled={selectedBatchDays.length === 0}
                  onClick={() => {
                    onBatchSetDays(selectedBatchDays, 'medium')
                    setSelectedBatchDays([])
                  }}
                >
                  设为中碳日
                </button>
              )}
              <button
                type="button"
                className="batch-btn low"
                disabled={selectedBatchDays.length === 0}
                onClick={() => {
                  onBatchSetDays(selectedBatchDays, 'low')
                  setSelectedBatchDays([])
                }}
              >
                {method === 'tanchengyi' ? '设为极低碳' : '设为低碳日'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 上下文菜单 */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div
            ref={menuRef}
            className="context-menu-box"
            role="menu"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.14 }}
          >
            <div className="context-menu-head">
              {days[contextMenu.dayIndex]?.dayLabel}快速排期
            </div>
            <button
              type="button"
              className="context-menu-item"
              onClick={() => {
                onSelectDay(contextMenu.dayIndex)
                setContextMenu(null)
              }}
            >
              查看当日环与食谱
            </button>
            <button
              type="button"
              className="context-menu-item"
              onClick={() => {
                onSetDayType(contextMenu.dayIndex, 'high')
                setContextMenu(null)
              }}
            >
              设为{method === 'tanchengyi' ? '极高碳日' : '高碳日'}
            </button>
            {method === 'kaishengwang' && (
              <button
                type="button"
                className="context-menu-item"
                onClick={() => {
                  onSetDayType(contextMenu.dayIndex, 'medium')
                  setContextMenu(null)
                }}
              >
                设为中碳日
              </button>
            )}
            <button
              type="button"
              className="context-menu-item"
              onClick={() => {
                onSetDayType(contextMenu.dayIndex, 'low')
                setContextMenu(null)
              }}
            >
              设为{method === 'tanchengyi' ? '极低碳日' : '低碳日'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Apple Health 极简周能量趋势卡 */}
      <div className="fitness-chart-card">
        <div className="fitness-chart-top">
          <div>
            <span className="fitness-tile-kicker">周均摄入</span>
            <div className="fitness-tile-big tabular" style={{ color: '#FF375F' }}>
              <AnimatedNumber value={summary.avgCalories} />
              <small style={{ color: 'var(--text-secondary)', fontSize: 12 }}> 千卡/天</small>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="fitness-tile-kicker">周总碳水</span>
            <div className="fitness-tile-big tabular" style={{ color: '#92E82A' }}>
              <AnimatedNumber value={summary.totalCarbsG} />
              <small style={{ color: 'var(--text-secondary)', fontSize: 12 }}> 克</small>
            </div>
          </div>
        </div>

        <div className="chart-bars-area">
          <div className="tdee-line" style={{ bottom: `${tdeeLineBottomPct}%` }}>
            <span className="tdee-line-tag tabular">TDEE {tdee}</span>
          </div>

          {days.map((day) => {
            const totalHeightPct = Math.min(100, (day.calories / maxCalories) * 100)
            const carbShare = (day.carbCalories / day.calories) * 100
            const proteinShare = (day.proteinCalories / day.calories) * 100
            const fatShare = Math.max(0, 100 - carbShare - proteinShare)
            const isSelected = day.dayIndex === selectedDayIndex

            return (
              <div
                key={day.dayIndex}
                className="chart-col"
                onClick={() => onSelectDay(day.dayIndex)}
              >
                <span className="tabular" style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                  {day.calories}
                </span>
                <motion.div
                  className={`chart-stack ${isSelected ? '' : 'dimmed'}`}
                  initial={false}
                  animate={{ height: `${Math.max(12, totalHeightPct)}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                  style={{
                    outline: isSelected ? '1.5px solid rgba(255,255,255,0.75)' : 'none',
                  }}
                >
                  <div style={{ height: `${fatShare}%`, background: '#FF9F0A' }} />
                  <div style={{ height: `${proteinShare}%`, background: '#00D9F5' }} />
                  <div style={{ height: `${carbShare}%`, background: '#92E82A' }} />
                </motion.div>
                <span
                  className="chart-label"
                  style={{
                    color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: isSelected ? 700 : 500,
                  }}
                >
                  {day.shortLabel}
                </span>
              </div>
            )
          })}
        </div>

        <div className="decompose-legend" style={{ marginTop: 10 }}>
          <span>
            <span className="legend-dot" style={{ background: '#92E82A' }} />碳水
          </span>
          <span>
            <span className="legend-dot" style={{ background: '#00D9F5' }} />蛋白
          </span>
          <span>
            <span className="legend-dot" style={{ background: '#FF9F0A' }} />脂肪
          </span>
        </div>
      </div>

      {/* 高碳 vs 低碳对比滑块 */}
      <CarbComparisonSlider
        highDay={highDaySample}
        lowDay={lowDaySample}
        method={method}
      />
    </SpotlightCard>
  )
}
