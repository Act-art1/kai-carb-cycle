import {
  Barbell,
  Check,
  Clock,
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
    border: 'rgba(146, 232, 42, 0.35)',
  },
  post_strength: {
    bg: 'rgba(0, 217, 245, 0.14)',
    color: '#00D9F5',
    border: 'rgba(0, 217, 245, 0.35)',
  },
  liss_primary: {
    bg: 'rgba(255, 159, 10, 0.14)',
    color: '#FF9F0A',
    border: 'rgba(255, 159, 10, 0.35)',
  },
  rest_steps: {
    bg: 'rgba(255, 255, 255, 0.08)',
    color: '#D1D1D6',
    border: 'rgba(255, 255, 255, 0.18)',
  },
}

const HR_ZONES = [
  { id: 'Z1', label: '热身恢复', pctRange: '50-60%', color: '#64D2FF' },
  { id: 'Z2', label: '黄金燃脂', pctRange: '60-70%', color: '#92E82A' },
  { id: 'Z3', label: '有氧耐力', pctRange: '70-80%', color: '#FF9F0A' },
  { id: 'Z4', label: '乳酸阈值', pctRange: '80-90%', color: '#FF375F' },
  { id: 'Z5', label: '极限冲刺', pctRange: '90%+', color: '#BF5AF2' },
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
        ? '极高碳重启日'
        : '极低碳燃脂日'
      : selectedDay.carbType === 'high'
      ? '高碳日'
      : selectedDay.carbType === 'medium'
      ? '中碳日'
      : '低碳日'

  return (
    <SpotlightCard as="section" ariaLabel="每日训练与有氧处方">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Barbell size={18} color="#00D9F5" weight="duotone" />
            {selectedDay.dayLabel}训练与有氧处方（{dayModeText}）
          </h2>
          <p className="card-subtitle">
            根据当日碳水储备与 {age} 岁最大心率模型自动匹配训练部位、有氧时长与燃脂心率
          </p>
        </div>
        <span
          className="hero-day-badge"
          style={{
            marginTop: 0,
            fontSize: 12,
            padding: '4px 12px',
            background: badgeStyle.bg,
            color: badgeStyle.color,
            border: `1px solid ${badgeStyle.border}`,
          }}
        >
          {workout.cardioBadge}
        </span>
      </div>

      <div className="workout-grid">
        {/* 1. 力量训练部位 (#23 行内编辑) */}
        <div className="workout-tile">
          <div className="workout-tile-head">
            <span className="workout-tile-label">
              <Barbell size={14} color="#00D9F5" /> 力量训练部位
            </span>
            <span className="workout-duration-pill tabular">
              <Clock size={12} /> {workout.strengthDuration}
            </span>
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
              <PencilSimple size={14} color="#98989D" />
            </button>
          )}

          <p className="workout-desc">{workout.strengthIntensity}</p>
          <div className="exercise-chips">
            {workout.exercises.map((ex) => (
              <span key={ex} className="exercise-chip">
                {ex}
              </span>
            ))}
          </div>
        </div>

        {/* 2. 有氧策略与时长 */}
        <div className="workout-tile">
          <div className="workout-tile-head">
            <span className="workout-tile-label">
              <Pulse size={14} color="#92E82A" /> 有氧安排与时长
            </span>
          </div>
          <div className="workout-main-title tabular">{workout.cardioDuration}</div>
          <p className="workout-desc">{workout.cardioType}</p>
          <div className="cardio-rule-note">
            {workout.cardioVerdict === 'avoid_long'
              ? '高碳日优先保留糖原用于大肌群恢复与代谢重启，不做长时间有氧。'
              : workout.cardioVerdict === 'post_strength'
              ? '标准先力量后有氧节奏，避免提前消耗肌糖原影响主训练重量。'
              : workout.cardioVerdict === 'liss_primary'
              ? '低碳日低胰岛素窗口燃脂效率最高，坚持中低强度稳态即可。'
              : '保持日常步数活动，给关节与神经系统充分修复窗口。'}
          </div>
        </div>

        {/* 3. 个性化心率区间 (#12 智能浮层 + #17 动态数字) */}
        <div className="workout-tile">
          <div className="workout-tile-head">
            <span className="workout-tile-label">
              <Heartbeat size={14} color="#FA114F" /> 推荐有氧心率区间
              <SmartPopover
                label="心率区间算法"
                content="采用通用最大心率估算式（220 - 年龄），按当日训练模式匹配 54%~72% 黄金有氧燃脂区。"
              />
            </span>
            <span className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              上限约 {workout.maxHr} bpm
            </span>
          </div>
          <div className="workout-main-title tabular" style={{ color: '#FF4575' }}>
            <AnimatedNumber value={workout.targetHrMin} /> ~{' '}
            <AnimatedNumber value={workout.targetHrMax} />{' '}
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
              bpm ({minPct}%~{maxPct}%)
            </span>
          </div>
          <p className="workout-desc">
            按 {age} 岁实时校准，建议佩戴 Apple Watch 保持在高亮区段。
          </p>

          <div className="hr-zone-box">
            <div className="hr-zone-track">
              {HR_ZONES.map((z) => (
                <div
                  key={z.id}
                  className="hr-zone-segment"
                  style={{ background: z.color }}
                  title={`${z.id} ${z.label} (${z.pctRange})`}
                />
              ))}
              <div
                className="hr-zone-active"
                style={{ left: `${leftPos}%`, width: `${barWidth}%` }}
              />
            </div>
            <div className="hr-zone-labels tabular">
              <span>Z1 50%</span>
              <span>Z2 燃脂区</span>
              <span>Z3 有氧</span>
              <span>Z4 阈值</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 底部练前练后窗口期协同提示 */}
      <div className="workout-tip-bar">
        <Sparkle size={15} color="#92E82A" weight="fill" style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          <strong>训练与碳水协同提示：</strong>
          {workout.timingTip}
        </span>
      </div>
    </SpotlightCard>
  )
}
