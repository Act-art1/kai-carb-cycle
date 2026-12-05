import {
  Barbell,
  Check,
  Heartbeat,
  PencilSimple,
  Pulse,
  Sparkle,
} from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import type { DayPlan, DietMethod } from '../engine/types'
import {
  AnimatedNumber,
  SmartPopover,
  SpotlightCard,
} from './interactions/MotionPrimitives'

interface WorkoutGuidanceCardProps {
  selectedDay: DayPlan
  age: number
  method: DietMethod
  customTitle?: string
  onSaveCustomTitle: (dayIndex: number, nextTitle: string) => void
}

const VERDICT_BADGE_STYLE: Record<
  DayPlan['workout']['cardioVerdict'],
  { bg: string; color: string; border: string }
> = {
  avoid_long: {
    bg: 'rgba(146, 232, 42, 0.14)',
    color: '#92E82A',
    border: 'rgba(146, 232, 42, 0.3)',
  },
  post_strength: {
    bg: 'rgba(0, 217, 245, 0.14)',
    color: '#00D9F5',
    border: 'rgba(0, 217, 245, 0.3)',
  },
  liss_primary: {
    bg: 'rgba(255, 159, 10, 0.14)',
    color: '#FF9F0A',
    border: 'rgba(255, 159, 10, 0.3)',
  },
  rest_steps: {
    bg: 'rgba(255, 255, 255, 0.08)',
    color: '#D1D1D6',
    border: 'rgba(255, 255, 255, 0.16)',
  },
}

const HR_ZONES = [
  { id: 'Z1', label: '热身', color: '#64D2FF' },
  { id: 'Z2', label: '燃脂', color: '#92E82A' },
  { id: 'Z3', label: '有氧', color: '#FF9F0A' },
  { id: 'Z4', label: '阈值', color: '#FF375F' },
  { id: 'Z5', label: '极限', color: '#BF5AF2' },
]

export function WorkoutGuidanceCard({
  selectedDay,
  age,
  method,
  customTitle,
  onSaveCustomTitle,
}: WorkoutGuidanceCardProps) {
  const { workout } = selectedDay
  const badgeStyle = VERDICT_BADGE_STYLE[workout.cardioVerdict]

  const displayedMuscle = customTitle?.trim() || workout.focusMuscle
  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState(displayedMuscle)

  useEffect(() => {
    setEditing(false)
    setDraftTitle(customTitle?.trim() || workout.focusMuscle)
  }, [selectedDay.dayIndex, customTitle, workout.focusMuscle])

  const commitTitle = () => {
    setEditing(false)
    onSaveCustomTitle(selectedDay.dayIndex, draftTitle.trim())
  }

  const minPct = Math.round((workout.targetHrMin / workout.maxHr) * 100)
  const maxPct = Math.round((workout.targetHrMax / workout.maxHr) * 100)
  const leftPos = Math.max(0, Math.min(92, ((minPct - 50) / 50) * 100))
  const rightPos = Math.max(leftPos + 8, Math.min(100, ((maxPct - 50) / 50) * 100))
  const barWidth = rightPos - leftPos

  const dayModeText =
    method === 'tanchengyi'
      ? selectedDay.carbType === 'high'
        ? '极高碳日'
        : '极低碳日'
      : selectedDay.carbType === 'high'
      ? '高碳日'
      : selectedDay.carbType === 'medium'
      ? '中碳日'
      : '低碳日'

  return (
    <SpotlightCard as="section" ariaLabel="每日训练与有氧处方">
      <div className="ios-section-head">
        <div>
          <h2 className="ios-section-title">
            {selectedDay.dayLabel}训练与有氧
          </h2>
          <span className="ios-section-meta">{dayModeText}处方</span>
        </div>
        <span
          className="hero-day-badge"
          style={{
            marginTop: 0,
            fontSize: 11.5,
            padding: '4px 10px',
            background: badgeStyle.bg,
            color: badgeStyle.color,
            border: `1px solid ${badgeStyle.border}`,
          }}
        >
          {workout.cardioBadge}
        </span>
      </div>

      <div className="fitness-workout-grid">
        {/* 1. 力量训练 */}
        <div className="fitness-tile">
          <div className="fitness-tile-top">
            <span className="fitness-icon-badge" style={{ background: 'rgba(0, 217, 245, 0.14)' }}>
              <Barbell size={16} color="#00D9F5" weight="fill" />
            </span>
            <span className="fitness-tile-kicker">力量部位</span>
          </div>

          {editing ? (
            <div className="inline-edit-row">
              <input
                type="text"
                className="inline-edit-input"
                aria-label="编辑当日训练部位"
                value={draftTitle}
                autoFocus
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle()
                  if (e.key === 'Escape') {
                    setEditing(false)
                    setDraftTitle(displayedMuscle)
                  }
                }}
                onBlur={commitTitle}
              />
              <button
                type="button"
                className="inline-save-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitTitle}
                aria-label="保存训练部位"
              >
                <Check size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="inline-editable-title"
              onClick={() => setEditing(true)}
              title="点击可自定义修改当日训练部位"
            >
              <span>{displayedMuscle}</span>
              <PencilSimple size={13} color="#8E8E93" />
            </button>
          )}

          <div className="fitness-tile-big tabular" style={{ color: '#00D9F5' }}>
            {workout.strengthDuration}
          </div>

          <div className="exercise-chips">
            {workout.exercises.map((ex) => (
              <span key={ex} className="exercise-chip">
                {ex}
              </span>
            ))}
          </div>
        </div>

        {/* 2. 有氧安排 */}
        <div className="fitness-tile">
          <div className="fitness-tile-top">
            <span className="fitness-icon-badge" style={{ background: 'rgba(146, 232, 42, 0.14)' }}>
              <Pulse size={16} color="#92E82A" weight="fill" />
            </span>
            <span className="fitness-tile-kicker">有氧建议</span>
          </div>

          <div className="fitness-tile-big tabular" style={{ color: '#92E82A' }}>
            {workout.cardioDuration}
          </div>

          <p className="fitness-tile-desc">{workout.cardioType}</p>
        </div>

        {/* 3. 燃脂心率区间 */}
        <div className="fitness-tile">
          <div className="fitness-tile-top" style={{ justifyContent: 'space-between', width: '100%' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span className="fitness-icon-badge" style={{ background: 'rgba(250, 17, 79, 0.16)' }}>
                <Heartbeat size={16} color="#FA114F" weight="fill" />
              </span>
              <span className="fitness-tile-kicker">推荐心率</span>
            </div>
            <SmartPopover
              label="心率区间说明"
              content={`按 ${age} 岁估算最大心率 ${workout.maxHr} bpm，目标落在 ${minPct}%~${maxPct}% 黄金燃脂有氧区。`}
            />
          </div>

          <div className="fitness-tile-big tabular" style={{ color: '#FF375F' }}>
            <AnimatedNumber value={workout.targetHrMin} /> ~{' '}
            <AnimatedNumber value={workout.targetHrMax} />{' '}
            <small style={{ color: 'var(--text-secondary)', fontSize: 12 }}>bpm</small>
          </div>

          <div className="hr-zone-box">
            <div className="hr-zone-track">
              {HR_ZONES.map((z) => (
                <div
                  key={z.id}
                  className="hr-zone-segment"
                  style={{ background: z.color }}
                  title={`${z.id} ${z.label}`}
                />
              ))}
              <div
                className="hr-zone-active"
                style={{ left: `${leftPos}%`, width: `${barWidth}%` }}
              />
            </div>
            <div className="hr-zone-labels tabular">
              <span>Z1</span>
              <span>Z2 燃脂</span>
              <span>Z3 有氧</span>
              <span>Z4</span>
              <span>Z5</span>
            </div>
          </div>
        </div>
      </div>

      <div className="fitness-compact-tip">
        <Sparkle size={14} color="#92E82A" weight="fill" style={{ flexShrink: 0, marginTop: 2 }} />
        <span>{workout.timingTip}</span>
      </div>
    </SpotlightCard>
  )
}
