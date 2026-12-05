import {
  CaretLeft,
  CaretRight,
  Drop,
  Flame,
  Heart,
  Lightning,
  SneakerMove,
  TrendDown,
} from '@phosphor-icons/react'
import { AnimatePresence, motion, type PanInfo } from 'motion/react'
import { useRef } from 'react'
import type {
  AppleHealthSnapshot,
  DayPlan,
  DietMethod,
  TdeeBreakdown,
  WeeklySummary,
} from '../engine/types'
import { ActivityRings } from './ActivityRings'
import {
  AnimatedNumber,
  SmartPopover,
  SpotlightCard,
} from './interactions/MotionPrimitives'

interface HeroOverviewProps {
  metrics: TdeeBreakdown
  days: DayPlan[]
  selectedDayIndex: number
  onSelectDay: (dayIndex: number) => void
  selectedDay: DayPlan
  summary: WeeklySummary
  method: DietMethod
  maxDayCarbs: number
  healthSnapshot: AppleHealthSnapshot | null
  useHealthTdee: boolean
  onToggleUseHealthTdee: (use: boolean) => void
  onOpenHealthModal: () => void
}

const CARB_TYPE_NAME: Record<DayPlan['carbType'], string> = {
  high: '高碳日',
  medium: '中碳日',
  low: '低碳日',
}

function MiniSparkBars({
  values,
  color,
}: {
  values: number[]
  color: string
}) {
  return (
    <div className="sparkbar-row" aria-hidden="true">
      {values.map((v, i) => (
        <span
          key={i}
          className="sparkbar-col"
          style={{
            height: `${Math.max(12, Math.min(100, v))}%`,
            backgroundColor: v > 16 ? color : 'rgba(255,255,255,0.1)',
            opacity: v > 16 ? 0.92 : 1,
          }}
        />
      ))}
    </div>
  )
}

export function HeroOverview({
  metrics,
  days,
  selectedDayIndex,
  onSelectDay,
  selectedDay,
  summary,
  method,
  maxDayCarbs,
  healthSnapshot,
  useHealthTdee,
  onToggleUseHealthTdee,
  onOpenHealthModal,
}: HeroOverviewProps) {
  const dirRef = useRef<number>(1)

  const goToDay = (nextIdx: number) => {
    const wrapped = (nextIdx + days.length) % days.length
    dirRef.current = nextIdx > selectedDayIndex ? 1 : -1
    onSelectDay(wrapped)
  }

  const handleDragEnd = (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -48 || info.velocity.x < -360) {
      goToDay(selectedDayIndex + 1)
    } else if (info.offset.x > 48 || info.velocity.x > 360) {
      goToDay(selectedDayIndex - 1)
    }
  }

  const dayTypeLabel =
    method === 'tanchengyi'
      ? selectedDay.carbType === 'high'
        ? '极高碳日'
        : '极低碳日'
      : CARB_TYPE_NAME[selectedDay.carbType]

  const badgeClass =
    selectedDay.carbType === 'high'
      ? 'badge-high'
      : selectedDay.carbType === 'medium'
      ? 'badge-medium'
      : 'badge-low'

  const moveProgress = Math.min(1, selectedDay.calories / Math.max(1, metrics.tdee))
  const carbProgress = Math.min(1, selectedDay.carbsG / Math.max(1, maxDayCarbs))
  const proteinProgress = Math.min(
    1,
    selectedDay.proteinCalories / Math.max(1, selectedDay.calories * 0.32)
  )

  const bmrPct = Math.round((metrics.bmr / metrics.tdee) * 100)
  const actPct = Math.round((metrics.activityBurn / metrics.tdee) * 100)
  const tefPct = Math.max(0, 100 - bmrPct - actPct)

  const carbPct = Math.round((selectedDay.carbCalories / selectedDay.calories) * 100)
  const proteinPct = Math.round((selectedDay.proteinCalories / selectedDay.calories) * 100)
  const fatPct = Math.max(0, 100 - carbPct - proteinPct)

  const deltaVsTdee = selectedDay.calorieDeltaVsTdee
  const deltaText =
    deltaVsTdee <= 0
      ? `缺口 ${Math.abs(deltaVsTdee)} kcal`
      : `盈余 +${deltaVsTdee} kcal`

  const weeklyChangeText =
    summary.estimatedWeeklyWeightChangeKg < 0
      ? `${summary.estimatedWeeklyWeightChangeKg} kg`
      : summary.estimatedWeeklyWeightChangeKg > 0
      ? `+${summary.estimatedWeeklyWeightChangeKg} kg`
      : '0.0 kg'

  // 微柱图数据（贴近 Apple Fitness 视觉韵律）
  const bmrBars = [14, 14, 28, 42, 60, 72, 65, 55, 70, 82, 74, 62, 50, 68, 76, 58, 44, 30, 16, 14]
  const tdeeBars = [
    14,
    18,
    24,
    Math.round(bmrPct * 0.9),
    Math.round(bmrPct),
    88,
    92,
    Math.round(actPct * 2.2),
    75,
    68,
    82,
    96,
    78,
    60,
    Math.round(tefPct * 3),
    42,
    30,
    22,
    16,
    14,
  ]
  const weekCalMax = Math.max(...days.map((d) => d.calories), 1)
  const weekBars = days.flatMap((d) => {
    const pct = Math.round((d.calories / weekCalMax) * 95)
    return [Math.max(18, pct - 14), pct]
  })
  const waterBars = [16, 35, 62, 78, 52, 84, 70, 90, 64, 82, 58, 72, 46, 32, 18, 14]

  return (
    <SpotlightCard as="section" ariaLabel="当日代谢健身环与营养摘要">
      {/* 顶部紧致 7 天快速切换条 */}
      <div className="hero-day-strip">
        <div className="hero-day-pills" role="tablist" aria-label="切换星期">
          {days.map((d) => {
            const active = d.dayIndex === selectedDayIndex
            const dotColor =
              d.carbType === 'high'
                ? '#92E82A'
                : d.carbType === 'medium'
                ? '#00D9F5'
                : '#FF9F0A'
            return (
              <button
                key={d.dayIndex}
                type="button"
                role="tab"
                aria-selected={active}
                className={`hero-day-chip ${active ? 'active' : ''}`}
                onClick={() => {
                  dirRef.current = d.dayIndex >= selectedDayIndex ? 1 : -1
                  onSelectDay(d.dayIndex)
                }}
              >
                {active && (
                  <motion.span
                    layoutId="hero-day-active-bg"
                    className="hero-day-chip-bg"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="hero-day-chip-text">{d.shortLabel}</span>
                <span
                  className="hero-day-dot"
                  style={{ backgroundColor: dotColor }}
                />
              </button>
            )
          })}
        </div>

        <div className="hero-swipe-arrows">
          <button
            type="button"
            className="hero-arrow-btn"
            onClick={() => goToDay(selectedDayIndex - 1)}
            aria-label="上一天"
          >
            <CaretLeft size={14} weight="bold" />
          </button>
          <span className="hero-swipe-hint">左右滑动切日期</span>
          <button
            type="button"
            className="hero-arrow-btn"
            onClick={() => goToDay(selectedDayIndex + 1)}
            aria-label="下一天"
          >
            <CaretRight size={14} weight="bold" />
          </button>
        </div>
      </div>

      {/* 可左右手势滑动的 Apple Fitness 健身圆环摘要卡 */}
      <div className="fitness-swipe-stage">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selectedDay.dayIndex}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            initial={{ opacity: 0, x: dirRef.current * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -dirRef.current * 24 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="fitness-summary-card"
          >
            <div className="fitness-summary-ring-col">
              <ActivityRings
                size={156}
                strokeWidth={15}
                gap={4}
                showStartArrow
                rings={[
                  {
                    id: 'move',
                    progress: moveProgress,
                    colorStart: '#FA114F',
                    colorEnd: '#FF4575',
                    trackColor: 'rgba(250, 17, 79, 0.18)',
                  },
                  {
                    id: 'carb',
                    progress: carbProgress,
                    colorStart: '#92E82A',
                    colorEnd: '#C4FF4D',
                    trackColor: 'rgba(146, 232, 42, 0.18)',
                  },
                  {
                    id: 'protein',
                    progress: proteinProgress,
                    colorStart: '#00D9F5',
                    colorEnd: '#52EEFF',
                    trackColor: 'rgba(0, 217, 245, 0.18)',
                  },
                ]}
              />
            </div>

            <div className="fitness-summary-data-col">
              <div className="summary-day-top">
                <strong className="summary-day-name">
                  {selectedDay.dayLabel}健身圆环
                </strong>
                <span className={`hero-day-badge ${badgeClass}`} style={{ marginTop: 0 }}>
                  {dayTypeLabel}
                </span>
              </div>

              <div className="summary-stat-row">
                <span className="summary-stat-label">目标热量</span>
                <span className="summary-stat-val tabular" style={{ color: '#FF375F' }}>
                  <AnimatedNumber value={selectedDay.calories} />
                  <small>/{metrics.tdee} 千卡</small>
                </span>
              </div>

              <div className="summary-stat-row">
                <span className="summary-stat-label">碳水化合物</span>
                <span className="summary-stat-val tabular" style={{ color: '#92E82A' }}>
                  <AnimatedNumber value={selectedDay.carbsG} />
                  <small> 克 ({selectedDay.carbPerKg}g/kg)</small>
                </span>
              </div>

              <div className="summary-stat-row">
                <span className="summary-stat-label">蛋白 / 脂肪</span>
                <span className="summary-stat-val tabular" style={{ color: '#00D9F5' }}>
                  <AnimatedNumber value={selectedDay.proteinG} />g
                  <small style={{ color: '#FF9F0A' }}> / {selectedDay.fatG}g 脂</small>
                </span>
              </div>

              <div className="summary-sub-training">
                {selectedDay.trainingLabel} | {deltaText}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Apple Fitness 同款 2×2 极简指标微柱图网格 */}
      <div className="apple-metric-grid">
        <div className="apple-metric-tile">
          <div className="apple-metric-head">
            <span className="apple-metric-title">
              <Flame size={14} color="#BF5AF2" weight="fill" /> 基础代谢
            </span>
            <SmartPopover
              label="基础代谢率 BMR"
              content="采用 Mifflin-St Jeor 公式或 Apple Health 静息能量校准，代表每日静息最低消耗。"
            />
          </div>
          <div className="apple-metric-sub">BMR 静息</div>
          <div className="apple-metric-num tabular" style={{ color: '#BF5AF2' }}>
            <AnimatedNumber value={metrics.bmr} />
            <span>千卡</span>
          </div>
          <MiniSparkBars values={bmrBars} color="#BF5AF2" />
        </div>

        <div className="apple-metric-tile">
          <div className="apple-metric-head">
            <span className="apple-metric-title">
              <Lightning size={14} color="#00D9F5" weight="fill" /> 每日总消耗
            </span>
            <SmartPopover
              label="TDEE 总消耗"
              content={
                metrics.isHealthCalibrated
                  ? `使用 Apple Health 实测校准 (${metrics.tdee} 千卡)，公式预估 ${metrics.formulaTdee} 千卡。`
                  : `BMR ${metrics.bmr} + 活动 ${metrics.activityBurn} + 食物热效应 ${metrics.tef} 千卡。`
              }
            />
          </div>
          <div className="apple-metric-sub">
            {metrics.isHealthCalibrated ? 'Health 实测' : 'TDEE 预估'}
          </div>
          <div className="apple-metric-num tabular" style={{ color: '#00D9F5' }}>
            <AnimatedNumber value={metrics.tdee} />
            <span>千卡</span>
          </div>
          <MiniSparkBars values={tdeeBars} color="#00D9F5" />
        </div>

        <div className="apple-metric-tile">
          <div className="apple-metric-head">
            <span className="apple-metric-title">
              <TrendDown size={14} color="#92E82A" weight="fill" /> 周均减脂
            </span>
          </div>
          <div className="apple-metric-sub">
            日均{summary.avgDeltaVsTdee >= 0 ? `缺口 ${summary.avgDeltaVsTdee}` : `盈余 +${Math.abs(summary.avgDeltaVsTdee)}`} 千卡
          </div>
          <div className="apple-metric-num tabular" style={{ color: '#92E82A' }}>
            {weeklyChangeText}
            <span>/周</span>
          </div>
          <MiniSparkBars values={weekBars} color="#92E82A" />
        </div>

        <div className="apple-metric-tile">
          <div className="apple-metric-head">
            <span className="apple-metric-title">
              <Drop size={14} color="#FF9F0A" weight="fill" /> 饮水与供能比
            </span>
          </div>
          <div className="apple-metric-sub tabular">
            碳{carbPct}% 蛋{proteinPct}% 脂{fatPct}%
          </div>
          <div className="apple-metric-num tabular" style={{ color: '#FF9F0A' }}>
            <AnimatedNumber value={selectedDay.waterRecommendedMl / 1000} decimals={1} />
            <span>升/天</span>
          </div>
          <MiniSparkBars values={waterBars} color="#FF9F0A" />
        </div>
      </div>

      {/* Apple Health 精简同步状态条 */}
      <div className="health-strip">
        {healthSnapshot ? (
          <>
            <div className="health-strip-left">
              <span className="health-badge">
                <Heart size={13} color="#FA114F" weight="fill" />
                Health 已同步
              </span>
              <span className="health-strip-metrics tabular">
                {healthSnapshot.steps !== undefined && (
                  <span>
                    <SneakerMove size={13} color="#92E82A" /> {healthSnapshot.steps} 步
                  </span>
                )}
                {healthSnapshot.activeEnergyKcal !== undefined && (
                  <span>活动 {healthSnapshot.activeEnergyKcal} 千卡</span>
                )}
                <span style={{ color: 'var(--text-secondary)' }}>
                  实测 {metrics.isHealthCalibrated ? metrics.tdee : '未启用'} vs 公式 {metrics.formulaTdee}
                </span>
              </span>
            </div>

            <div className="health-strip-actions">
              {(healthSnapshot.activeEnergyKcal !== undefined ||
                healthSnapshot.basalEnergyKcal !== undefined) && (
                <button
                  type="button"
                  className={`health-switch-btn ${useHealthTdee ? 'active' : ''}`}
                  onClick={() => onToggleUseHealthTdee(!useHealthTdee)}
                >
                  {useHealthTdee ? '实测校准中' : '启用实测'}
                </button>
              )}
              <button type="button" className="btn-ghost-pill" onClick={onOpenHealthModal}>
                管理
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="health-strip-left">
              <span className="health-badge muted">
                <Heart size={13} color="#FA114F" weight="fill" />
                Apple Health
              </span>
              <span className="health-strip-metrics">
                用快捷指令同步 iPhone 体重、步数与实测消耗
              </span>
            </div>
            <button type="button" className="btn-ghost-pill" onClick={onOpenHealthModal}>
              配置同步
            </button>
          </>
        )}
      </div>
    </SpotlightCard>
  )
}
