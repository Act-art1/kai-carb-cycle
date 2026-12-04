import {
  Drop,
  Flame,
  Heart,
  Lightning,
  SneakerMove,
  TrendDown,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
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
  TiltStage,
} from './interactions/MotionPrimitives'

interface HeroOverviewProps {
  metrics: TdeeBreakdown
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

export function HeroOverview({
  metrics,
  selectedDay,
  summary,
  method,
  maxDayCarbs,
  healthSnapshot,
  useHealthTdee,
  onToggleUseHealthTdee,
  onOpenHealthModal,
}: HeroOverviewProps) {
  const dayTypeLabel =
    method === 'tanchengyi'
      ? selectedDay.carbType === 'high'
        ? '极高碳重启日'
        : '极低碳燃脂日'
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
      ? `缺口 ${Math.abs(deltaVsTdee)}`
      : `盈余 +${deltaVsTdee}`

  const weeklyChangeText =
    summary.estimatedWeeklyWeightChangeKg < 0
      ? `约减重 ${Math.abs(summary.estimatedWeeklyWeightChangeKg)} kg/周`
      : summary.estimatedWeeklyWeightChangeKg > 0
      ? `约增重 +${summary.estimatedWeeklyWeightChangeKg} kg/周`
      : '体重基本维持稳定'

  return (
    <SpotlightCard as="section" ariaLabel="当日代谢三环与营养总览">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            {selectedDay.dayLabel}代谢健身环 / {dayTypeLabel}
          </h2>
          <p className="card-subtitle">建议训练：{selectedDay.trainingLabel}</p>
        </div>
        <span
          className={`hero-day-badge ${badgeClass}`}
          style={{ marginTop: 0, fontSize: 12, padding: '4px 12px' }}
        >
          {dayTypeLabel}
        </span>
      </div>

      <div className="hero-grid">
        {/* #8 三维倾斜舞台 + 苹果健身同心三环 */}
        <TiltStage>
          <ActivityRings
            size={254}
            strokeWidth={17}
            gap={5}
            rings={[
              {
                id: 'move',
                progress: moveProgress,
                colorStart: '#FA114F',
                colorEnd: '#FF4575',
                trackColor: 'rgba(250, 17, 79, 0.16)',
              },
              {
                id: 'carb',
                progress: carbProgress,
                colorStart: '#92E82A',
                colorEnd: '#C4FF4D',
                trackColor: 'rgba(146, 232, 42, 0.16)',
              },
              {
                id: 'protein',
                progress: proteinProgress,
                colorStart: '#00D9F5',
                colorEnd: '#52EEFF',
                trackColor: 'rgba(0, 217, 245, 0.16)',
              },
            ]}
          />
          <div className="hero-ring-center">
            <AnimatedNumber value={selectedDay.calories} className="hero-kcal-num" />
            <span className="hero-kcal-unit">目标 kcal</span>
            <span className={`hero-day-badge ${badgeClass}`}>{deltaText}</span>
          </div>
        </TiltStage>

        {/* 右侧四大代谢指标 + TDEE 构成条 */}
        <div>
          <div className="kpi-grid">
            <div className="kpi-tile">
              <div className="kpi-label">
                <Flame size={14} color="#FA114F" weight="duotone" /> 基础代谢率 (BMR)
                <SmartPopover
                  label="基础代谢率 BMR"
                  content="采用 Mifflin-St Jeor 公式计算，指完全静止卧床 24 小时维持呼吸、心跳和体温的最低热量。"
                />
              </div>
              <div className="kpi-value tabular">
                <AnimatedNumber value={metrics.bmr} />
                <span className="kpi-unit">kcal/天</span>
              </div>
              <div className="kpi-sub">静息维持生命最低消耗</div>
            </div>

            <div className="kpi-tile">
              <div className="kpi-label">
                <Lightning size={14} color="#FF9F0A" weight="duotone" /> 每日总消耗 (TDEE)
                <SmartPopover
                  label="每日总消耗 TDEE"
                  content={
                    metrics.isHealthCalibrated
                      ? `当前使用 Apple Health 实测静息+活动校准 (${metrics.tdee} kcal)，公式预估为 ${metrics.formulaTdee} kcal。`
                      : 'TDEE = BMR × 活动系数，包含基础代谢、日常走动训练消耗以及消化食物消耗的热效应 (TEF)。'
                  }
                />
              </div>
              <div className="kpi-value tabular">
                <AnimatedNumber value={metrics.tdee} />
                <span className="kpi-unit">kcal/天</span>
              </div>
              <div className="kpi-sub">
                {metrics.isHealthCalibrated
                  ? `Apple Health 实测校准（公式 ${metrics.formulaTdee} kcal）`
                  : '基础代谢 + 活动 + 食物热效应'}
              </div>
            </div>

            <div className="kpi-tile">
              <div className="kpi-label">
                <TrendDown size={14} color="#92E82A" weight="duotone" /> 周均热量与减脂预期
              </div>
              <div className="kpi-value tabular">
                <AnimatedNumber value={summary.avgCalories} />
                <span className="kpi-unit">kcal/日</span>
              </div>
              <div className="kpi-sub">
                周均
                {summary.avgDeltaVsTdee >= 0
                  ? `缺口 ${summary.avgDeltaVsTdee}`
                  : `盈余 +${Math.abs(summary.avgDeltaVsTdee)}`}{' '}
                kcal / {weeklyChangeText}
              </div>
            </div>

            <div className="kpi-tile">
              <div className="kpi-label">
                <Drop size={14} color="#00D9F5" weight="duotone" /> 当日饮水与电解质
              </div>
              <div className="kpi-value tabular">
                <AnimatedNumber value={selectedDay.waterRecommendedMl / 1000} decimals={1} />
                <span className="kpi-unit">L/天</span>
              </div>
              <div className="kpi-sub">
                {selectedDay.carbType === 'low'
                  ? '低碳糖原排水加速，已含额外 +400ml'
                  : '建议少量多次饮用，搭配适量蔬菜钠钾'}
              </div>
            </div>
          </div>

          <div className="tdee-decompose">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)' }}>每日总消耗 (TDEE) 能量构成</span>
              <span className="tabular" style={{ fontWeight: 700 }}>
                {metrics.tdee} kcal (100%)
              </span>
            </div>
            <div className="decompose-bar">
              <motion.div
                initial={false}
                animate={{ width: `${bmrPct}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                style={{ background: '#FA114F' }}
                title={`BMR ${metrics.bmr} kcal`}
              />
              <motion.div
                initial={false}
                animate={{ width: `${actPct}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                style={{ background: '#92E82A' }}
                title={`活动消耗 ${metrics.activityBurn} kcal`}
              />
              <motion.div
                initial={false}
                animate={{ width: `${tefPct}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                style={{ background: '#00D9F5' }}
                title={`食物热效应 ${metrics.tef} kcal`}
              />
            </div>
            <div className="decompose-legend">
              <span>
                <span className="legend-dot" style={{ background: '#FA114F' }} />
                基础代谢 {metrics.bmr} kcal ({bmrPct}%)
              </span>
              <span>
                <span className="legend-dot" style={{ background: '#92E82A' }} />
                日常与运动 {metrics.activityBurn} kcal ({actPct}%)
              </span>
              <span>
                <span className="legend-dot" style={{ background: '#00D9F5' }} />
                食物热效应 {metrics.tef} kcal ({tefPct}%)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Apple Health 同步状态栏 */}
      <div className="health-strip">
        {healthSnapshot ? (
          <>
            <div className="health-strip-left">
              <span className="health-badge">
                <Heart size={13} color="#FA114F" weight="fill" />
                Apple Health 已同步
              </span>
              <span className="health-strip-metrics tabular">
                {healthSnapshot.steps !== undefined && (
                  <span>
                    <SneakerMove size={13} color="#92E82A" /> {healthSnapshot.steps} 步
                  </span>
                )}
                {healthSnapshot.activeEnergyKcal !== undefined && (
                  <span>活动 {healthSnapshot.activeEnergyKcal} kcal</span>
                )}
                {healthSnapshot.weightKg !== undefined && (
                  <span>体重 {healthSnapshot.weightKg} kg</span>
                )}
                <span style={{ color: 'var(--text-secondary)' }}>
                  实测 {metrics.isHealthCalibrated ? metrics.tdee : '待启用'} vs 公式{' '}
                  {metrics.formulaTdee} kcal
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
                  {useHealthTdee ? '实测消耗校准中' : '切换为实测消耗'}
                </button>
              )}
              <button type="button" className="btn-ghost-pill" onClick={onOpenHealthModal}>
                管理同步
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="health-strip-left">
              <span className="health-badge muted">
                <Heart size={13} color="#FA114F" weight="duotone" />
                Apple Health
              </span>
              <span className="health-strip-metrics">
                通过 iPhone 快捷指令一键同步体重、今日步数与 Apple Watch 真实消耗
              </span>
            </div>
            <button type="button" className="btn-ghost-pill" onClick={onOpenHealthModal}>
              配置健康同步
            </button>
          </>
        )}
      </div>

      {/* 当日三大宏观营养素卡片 (#17 动态数字 + #18 动态进度) */}
      <div className="macro-grid">
        <div className="macro-card">
          <div className="macro-head">
            <span style={{ color: 'var(--ring-carb)' }}>碳水化合物 (Carbs)</span>
            <span className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {selectedDay.carbPerKg} g/kg
            </span>
          </div>
          <div className="macro-grams tabular">
            <AnimatedNumber value={selectedDay.carbsG} />
            <span className="kpi-unit">g</span>
          </div>
          <div className="macro-meta tabular">
            <span>{selectedDay.carbCalories} kcal (4 kcal/g)</span>
            <span>供能占 {carbPct}%</span>
          </div>
          <div className="macro-bar-track">
            <motion.div
              className="macro-bar-fill"
              initial={false}
              animate={{ width: `${Math.min(100, carbPct)}%` }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              style={{
                background: 'linear-gradient(90deg, #92E82A, #C4FF4D)',
              }}
            />
          </div>
        </div>

        <div className="macro-card">
          <div className="macro-head">
            <span style={{ color: 'var(--ring-protein)' }}>蛋白质 (Protein)</span>
            <span className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {selectedDay.proteinPerKg} g/kg
            </span>
          </div>
          <div className="macro-grams tabular">
            <AnimatedNumber value={selectedDay.proteinG} />
            <span className="kpi-unit">g</span>
          </div>
          <div className="macro-meta tabular">
            <span>{selectedDay.proteinCalories} kcal (4 kcal/g)</span>
            <span>供能占 {proteinPct}%</span>
          </div>
          <div className="macro-bar-track">
            <motion.div
              className="macro-bar-fill"
              initial={false}
              animate={{ width: `${Math.min(100, proteinPct)}%` }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              style={{
                background: 'linear-gradient(90deg, #00D9F5, #52EEFF)',
              }}
            />
          </div>
        </div>

        <div className="macro-card">
          <div className="macro-head">
            <span style={{ color: 'var(--ring-fat)' }}>优质脂肪 (Fat)</span>
            <span className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {selectedDay.fatPerKg} g/kg
            </span>
          </div>
          <div className="macro-grams tabular">
            <AnimatedNumber value={selectedDay.fatG} />
            <span className="kpi-unit">g</span>
          </div>
          <div className="macro-meta tabular">
            <span>{selectedDay.fatCalories} kcal (9 kcal/g)</span>
            <span>供能占 {fatPct}%</span>
          </div>
          <div className="macro-bar-track">
            <motion.div
              className="macro-bar-fill"
              initial={false}
              animate={{ width: `${Math.min(100, fatPct)}%` }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              style={{
                background: 'linear-gradient(90deg, #FF9F0A, #FFC247)',
              }}
            />
          </div>
        </div>
      </div>
    </SpotlightCard>
  )
}
